import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useState } from "react";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { money } from "@/lib/format";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";

export default function ReprintReceipt() {
  const [orders, setOrders] = useState([]);
  const [branch, setBranch] = useState(null);
  const [settings, setSettings] = useState(null);
  const [filters, setFilters] = useState({ receiptNo: "", customerName: "", date: "", cashier: "", paymentMethod: "" });
  const [previewOrder, setPreviewOrder] = useState(null);

  const load = async () => {
    const [o, branches, printSettings] = await Promise.all([
      api.entities.POSOrder.list("-date", 500),
      api.entities.Branch.list("-created_date", 10),
      api.entities.PrintSetting.list("-created_date", 10),
    ]);
    setOrders(o);
    setBranch(branches.find((b) => b.isDefault) || branches[0] || null);
    setSettings(printSettings[0] || null);
  };
  useEffect(() => { load(); }, []);

  const filtered = orders.filter((o) => {
    if (filters.receiptNo && !String(o.receiptNo).includes(filters.receiptNo)) return false;
    if (filters.customerName && !(o.customerName || "").toLowerCase().includes(filters.customerName.toLowerCase())) return false;
    if (filters.date && o.date !== filters.date) return false;
    if (filters.cashier && !(o.cashierName || "").toLowerCase().includes(filters.cashier.toLowerCase())) return false;
    if (filters.paymentMethod) {
      const methods = [];
      if (Number(o.cashAmount) > 0) methods.push("cash");
      if (Number(o.cardAmount) > 0) methods.push("card");
      if (Number(o.mobileAmount) > 0) methods.push("mobile");
      if (!methods.includes(filters.paymentMethod)) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader title="Reprint Receipt" description="Search past transactions and reprint receipts." />
      <Panel title="Search Filters" className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <Label className="text-xs text-muted-foreground">Invoice #</Label>
            <Input className="h-10" value={filters.receiptNo} onChange={(e) => setFilters({ ...filters, receiptNo: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Customer</Label>
            <Input className="h-10" value={filters.customerName} onChange={(e) => setFilters({ ...filters, customerName: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Date</Label>
            <DateInput aria-label="Receipt date" calendarLabel="Open receipt date calendar" className="h-10" value={filters.date} onValueChange={(date) => setFilters({ ...filters, date: date })} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cashier</Label>
            <Input className="h-10" value={filters.cashier} onChange={(e) => setFilters({ ...filters, cashier: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="receipt-filter-method" className="text-xs text-muted-foreground">Payment Method</Label>
            <GlassSelect id="receipt-filter-method" className="h-10" value={filters.paymentMethod} onValueChange={(value) => setFilters({ ...filters, paymentMethod: value })}>
              <GlassSelectOption value="">All</GlassSelectOption>
              <GlassSelectOption value="cash">Cash</GlassSelectOption>
              <GlassSelectOption value="card">Card</GlassSelectOption>
              <GlassSelectOption value="mobile">Mobile</GlassSelectOption>
            </GlassSelect>
          </div>
        </div>
      </Panel>

      {filtered.length === 0 ? (
        <EmptyState title="No matching transactions" description="Adjust your search filters to find transactions." />
      ) : (
        <Panel title={`Results (${filtered.length})`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Invoice #</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4 text-right">Total</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const methods = [];
                  if (Number(o.cashAmount) > 0) methods.push("Cash");
                  if (Number(o.cardAmount) > 0) methods.push("Card");
                  if (Number(o.mobileAmount) > 0) methods.push("Mobile");
                  return (
                    <tr key={o.id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-4 tabular-nums text-xs">{o.receiptNo}</td>
                      <td className="py-3 pr-4">{o.customerName}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{o.date}</td>
                      <td className="py-3 pr-4 text-right font-medium">{money(o.totalRevenue)}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{methods.join(", ") || "—"}</td>
                      <td className="py-3">
                        <Button size="sm" variant="outline" onClick={() => setPreviewOrder(o)}>
                          <Printer className="h-3.5 w-3.5" /> Reprint
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <PrintPreviewDialog
        open={!!previewOrder}
        onClose={() => setPreviewOrder(null)}
        order={previewOrder}
        branch={branch}
        settings={settings}
        type="receipt"
      />
    </div>
  );
}
