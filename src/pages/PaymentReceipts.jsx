import { useEffect, useState } from "react";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import PrintCenter from "@/components/print/PrintCenter";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";
import { Printer } from "lucide-react";
import { money } from "@/lib/format";

export default function PaymentReceipts() {
  const [transactions, setTransactions] = useState([]);
  const [branch, setBranch] = useState(null);
  const [settings, setSettings] = useState(null);
  const [previewTx, setPreviewTx] = useState(null);

  const load = async () => {
    const [tx, branches, printSettings] = await Promise.all([
      api.entities.CashTransaction.list("-date", 200),
      api.entities.Branch.list("-created_date", 10),
      api.entities.PrintSetting.list("-created_date", 10),
    ]);
    setTransactions(tx);
    setBranch(branches.find((b) => b.isDefault) || branches[0] || null);
    setSettings(printSettings[0] || null);
  };
  useEffect(() => { load(); }, []);

  const txToOrder = (t) => ({
    receiptNo: t.id?.slice(-8) || "",
    date: t.date,
    created_date: t.created_date,
    cashierName: "",
    customerName: t.party || (t.direction === "inflow" ? "Received from" : "Paid to"),
    lineItems: [{ productName: t.description || t.category || "Payment", quantity: 1, unitPrice: t.amount, lineTotal: t.amount }],
    subtotal: t.amount,
    discount: 0,
    tax: 0,
    totalRevenue: t.amount,
    cashAmount: t.paymentMethod === "cash" ? t.amount : 0,
    cardAmount: t.paymentMethod === "card" ? t.amount : 0,
    mobileAmount: t.paymentMethod === "mobile" ? t.amount : 0,
    totalPaid: t.amount,
    changeDue: 0,
    paymentStatus: "paid",
  });

  return (
    <div>
      <PageHeader title="Payment Receipts" description="Print receipts for cash transactions — payments received or made." />

      <PrintCenter
        title="Print Payment Receipt"
        subtitle="Select a cash transaction to generate a printable receipt"
        records={transactions}
        toOrder={txToOrder}
        branch={branch}
        settings={settings}
        type="receipt"
        placeholder="Select a transaction..."
        getLabel={(t) => `${t.date} — ${t.direction === "inflow" ? "Received" : "Paid"} — ${t.party || t.category || ""} — ${money(t.amount)}`}
      />

      <Panel title="Transaction history" className="mt-8">
        {transactions.length === 0 ? (
          <EmptyState title="No transactions" description="Cash transactions will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Party</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2">Direction</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4 text-muted-foreground">{t.date}</td>
                    <td className="py-3 pr-4 font-medium text-foreground">{t.description || t.category}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{t.party || "—"}</td>
                    <td className={`py-3 pr-4 text-right font-medium ${t.direction === "inflow" ? "text-positive" : "text-negative"}`}>{money(t.amount)}</td>
                    <td className="py-3"><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{t.direction}</span></td>
                    <td className="py-3">
                      <button onClick={() => setPreviewTx(t)} className="text-muted-foreground hover:text-primary" title="Print">
                        <Printer className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <PrintPreviewDialog
        open={!!previewTx}
        onClose={() => setPreviewTx(null)}
        order={previewTx ? txToOrder(previewTx) : null}
        branch={branch}
        settings={settings}
        type="receipt"
      />
    </div>
  );
}
