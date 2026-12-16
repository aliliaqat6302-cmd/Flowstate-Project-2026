import { useEffect, useState } from "react";
import { api } from "@/api/client";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import PurchaseForm from "@/components/products/PurchaseForm";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";
import PrintCenter from "@/components/print/PrintCenter";
import { Printer } from "lucide-react";
import { money } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [branch, setBranch] = useState(null);
  const [settings, setSettings] = useState(null);
  const [previewPurchase, setPreviewPurchase] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    const [p, prods, branches, printSettings] = await Promise.all([
      api.entities.Purchase.list("-date", 200),
      api.entities.Product.list("-created_date", 200),
      api.entities.Branch.list("-created_date", 10),
      api.entities.PrintSetting.list("-created_date", 10),
    ]);
    setPurchases(p);
    setProducts(prods);
    setBranch(branches.find((b) => b.isDefault) || branches[0] || null);
    setSettings(printSettings[0] || null);
  };
  useEffect(() => { load(); }, []);

  const totalSpent = purchases.reduce((a, p) => a + (Number(p.totalAmount) || 0), 0);
  const filtered = purchases.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (p.productName || "").toLowerCase().includes(q) || (p.supplier || "").toLowerCase().includes(q);
  });

  const purchaseToOrder = (p) => ({
    receiptNo: p.id?.slice(-8) || "",
    date: p.date,
    created_date: p.created_date,
    cashierName: "",
    customerName: p.supplier || "Supplier",
    lineItems: [{ productName: p.productName, quantity: p.quantity, unitPrice: p.unitCost, lineTotal: p.totalAmount }],
    subtotal: p.totalAmount,
    discount: 0,
    tax: 0,
    totalRevenue: p.totalAmount,
    cashAmount: p.paymentMethod === "cash" ? p.totalAmount : 0,
    cardAmount: p.paymentMethod === "card" ? p.totalAmount : 0,
    mobileAmount: p.paymentMethod === "mobile" ? p.totalAmount : 0,
    totalPaid: p.totalAmount,
    changeDue: 0,
    paymentStatus: "paid",
  });

  return (
    <div>
      <PageHeader title="Purchases" description="Stock purchases update inventory levels and create a cash outflow."
        action={
          <ActionSheet title="Record purchase" description="Receive stock and record the supplier payment." open={formOpen} onOpenChange={setFormOpen}>
            <PurchaseForm products={products} onDone={() => { setFormOpen(false); load(); }} />
          </ActionSheet>
        }
      />

      

      <Panel title="Purchase history" subtitle={`Total spent ${money(totalSpent)}`}>
        {purchases.length > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search by product or supplier…" />
            <span className="shrink-0 text-xs text-muted-foreground">{filtered.length} of {purchases.length}</span>
          </div>
        )}
        {purchases.length === 0 ? (
          <EmptyState title="No purchases recorded" description="Your stock purchases will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Supplier</th>
                  <th className="py-2 pr-4 text-right">Qty</th>
                  <th className="py-2 pr-4 text-right">Unit cost</th>
                  <th className="py-2 pr-4 text-right">Total</th>
                  <th className="py-2">Method</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-4 text-muted-foreground">{p.date}</td>
                    <td className="py-3 pr-4 font-medium text-foreground">{p.productName}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{p.supplier || "—"}</td>
                    <td className="py-3 pr-4 text-right">{p.quantity}</td>
                    <td className="py-3 pr-4 text-right text-muted-foreground">{money(p.unitCost)}</td>
                    <td className="py-3 pr-4 text-right font-medium text-foreground">{money(p.totalAmount)}</td>
                    <td className="py-3"><span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize text-muted-foreground">{p.paymentMethod}</span></td>
                    <td className="py-3">
                      <button onClick={() => setPreviewPurchase(p)} className="text-muted-foreground hover:text-primary" title="Print">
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

      <PrintCenter
        title="Print Purchase Receipt"
        subtitle="Select a purchase to generate a printable receipt"
        records={purchases}
        toOrder={purchaseToOrder}
        branch={branch}
        settings={settings}
        type="invoice"
        placeholder="Select a purchase..."
        getLabel={(p) => `${p.date} — ${p.productName} — ${p.supplier || "—"} — ${money(p.totalAmount)}`}
        className="mt-8"
      />

      <PrintPreviewDialog
        open={!!previewPurchase}
        onClose={() => setPreviewPurchase(null)}
        order={previewPurchase ? purchaseToOrder(previewPurchase) : null}
        branch={branch}
        settings={settings}
        type="invoice"
      />
    </div>
  );
}
