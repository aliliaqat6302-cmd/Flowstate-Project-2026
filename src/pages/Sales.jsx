import { useEffect, useState } from "react";
import { api } from "@/api/client";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import SaleForm from "@/components/sales/SaleForm";
import HeldInvoicesTab from "@/components/sales/HeldInvoicesTab";
import ReturnsTab from "@/components/sales/ReturnsTab";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";
import PrintCenter from "@/components/print/PrintCenter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Printer } from "lucide-react";
import { money } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [branch, setBranch] = useState(null);
  const [settings, setSettings] = useState(null);
  const [previewSale, setPreviewSale] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    const [s, p, c, branches, printSettings] = await Promise.all([
      api.entities.Sale.list("-date", 200),
      api.entities.Product.list("-created_date", 200),
      api.entities.Customer.list("-created_date", 200),
      api.entities.Branch.list("-created_date", 10),
      api.entities.PrintSetting.list("-created_date", 10),
    ]);
    setSales(s);
    setProducts(p);
    setCustomers(c);
    setBranch(branches.find((b) => b.isDefault) || branches[0] || null);
    setSettings(printSettings[0] || null);
  };
  useEffect(() => {
    load();
  }, []);

  const saleToOrder = (s) => ({
    receiptNo: s.id?.slice(-8) || "",
    date: s.date,
    created_date: s.created_date,
    cashierName: "",
    customerName: s.customerName || "Walk-in",
    lineItems: [
      {
        productName: s.productName,
        quantity: s.quantity,
        unitPrice: s.unitPrice,
        lineTotal: s.totalRevenue,
      },
    ],
    subtotal: s.totalRevenue,
    discount: 0,
    tax: 0,
    totalRevenue: s.totalRevenue,
    cashAmount: s.paymentStatus === "paid" ? s.totalRevenue : 0,
    cardAmount: 0,
    mobileAmount: 0,
    totalPaid: s.paymentStatus === "paid" ? s.totalRevenue : 0,
    changeDue: 0,
    paymentStatus: s.paymentStatus,
  });

  const filtered = sales.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.productName || "").toLowerCase().includes(q) ||
      (s.customerName || "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Sales"
        description="Every sale updates stock, cash and profit automatically."
        action={
          <ActionSheet title="Record sale" description="Save the transaction and update inventory." open={formOpen} onOpenChange={setFormOpen}>
            <SaleForm products={products} customers={customers} onDone={() => { setFormOpen(false); load(); }} />
          </ActionSheet>
        }
      />
      

      <Tabs defaultValue="history">
        <TabsList className="mb-6">
          <TabsTrigger value="history">Sales History</TabsTrigger>
          <TabsTrigger value="held">Held Invoices</TabsTrigger>
          <TabsTrigger value="returns">Returns</TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <Panel title="Sales history">
            {sales.length > 0 && (
              <div className="mb-4 flex items-center justify-between gap-3">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by product or customer…"
                />
                <span className="shrink-0 text-xs text-muted-foreground">
                  {filtered.length} of {sales.length}
                </span>
              </div>
            )}
            {sales.length === 0 ? (
              <EmptyState
                title="No sales recorded"
                description="Your first sale will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4 text-right">Qty</th>
                      <th className="py-2 pr-4 text-right">Revenue</th>
                      <th className="py-2 pr-4 text-right">Cost</th>
                      <th className="py-2 pr-4 text-right">Profit</th>
                      <th className="py-2">Status</th>
                      <th className="py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s) => (
                      <tr
                        key={s.id}
                        className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40"
                      >
                        <td className="py-3 pr-4 text-muted-foreground">
                          {s.date}
                        </td>
                        <td className="py-3 pr-4 font-medium text-foreground">
                          {s.productName}
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {s.customerName || "Walk-in"}
                        </td>
                        <td className="py-3 pr-4 text-right">{s.quantity}</td>
                        <td className="py-3 pr-4 text-right">
                          {money(s.totalRevenue)}
                        </td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">
                          {money(s.costOfSales)}
                        </td>
                        <td
                          className={`py-3 pr-4 text-right font-medium ${s.profit >= 0 ? "text-positive" : "text-negative"}`}
                        >
                          {money(s.profit)}
                        </td>
                        <td className="py-3">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            {s.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3">
                          <button
                            onClick={() => setPreviewSale(s)}
                            className="text-muted-foreground transition-colors hover:text-primary"
                            title="Print"
                          >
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
            title="Print Sales Receipt"
            subtitle="Select a sale to generate a printable receipt"
            records={sales}
            toOrder={saleToOrder}
            branch={branch}
            settings={settings}
            type="invoice"
            placeholder="Select a sale..."
            getLabel={(s) =>
              `${s.date} — ${s.productName} — ${s.customerName || "Walk-in"} — ${money(s.totalRevenue)}`
            }
            className="mt-8"
          />
        </TabsContent>

        <TabsContent value="held">
          <HeldInvoicesTab />
        </TabsContent>

        <TabsContent value="returns">
          <ReturnsTab branch={branch} settings={settings} />
        </TabsContent>
      </Tabs>

      <PrintPreviewDialog
        open={!!previewSale}
        onClose={() => setPreviewSale(null)}
        order={previewSale ? saleToOrder(previewSale) : null}
        branch={branch}
        settings={settings}
        type="invoice"
      />
    </div>
  );
}
