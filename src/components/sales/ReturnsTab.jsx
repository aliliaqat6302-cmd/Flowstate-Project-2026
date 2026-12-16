import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useState } from "react";
import { api } from "@/api/client";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SearchInput from "@/components/ui-kit/SearchInput";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";
import { Search, RotateCcw, Printer } from "lucide-react";
import { money, today } from "@/lib/format";
import { useToast } from "@/components/ui/use-toast";

export default function ReturnsTab({ branch, settings }) {
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [returnQtys, setReturnQtys] = useState({});
  const [reason, setReason] = useState("Damaged");
  const [reasonNotes, setReasonNotes] = useState("");
  const [refundMethod, setRefundMethod] = useState("cash");
  const [saving, setSaving] = useState(false);
  const [previewReturn, setPreviewReturn] = useState(null);
  const { toast } = useToast();

  const load = async () => {
    const [o, r] = await Promise.all([
      api.entities.POSOrder.list("-date", 200),
      api.entities.SaleReturn.list("-date", 200),
    ]);
    setOrders(o);
    setReturns(r);
  };
  useEffect(() => {
    load();
  }, []);

  const lower = search.trim().toLowerCase();
  const matchedOrders = lower
    ? orders.filter(
        (o) =>
          String(o.receiptNo || "").includes(lower) ||
          (o.customerName || "").toLowerCase().includes(lower) ||
          (o.date || "").includes(lower)
      )
    : [];

  const returnedQtys = {};
  if (selectedOrder) {
    returns
      .filter((r) => r.originalOrderId === selectedOrder.id)
      .forEach((r) => {
        (r.items || []).forEach((i) => {
          returnedQtys[i.productId] =
            (returnedQtys[i.productId] || 0) + (Number(i.quantity) || 0);
        });
      });
  }

  const maxReturnable = (item) => {
    const already = returnedQtys[item.productId] || 0;
    return Math.max(0, (Number(item.quantity) || 0) - already);
  };

  function refundFor(item, quantity) {
    const previouslyReturned = returnedQtys[item.productId] || 0;
    const price = Number(item.refundUnitPrice ?? item.unitPrice) || 0;
    return (Math.round((previouslyReturned + quantity) * price * 100) - Math.round(previouslyReturned * price * 100)) / 100;
  }

  const totalRefund = (selectedOrder?.lineItems || []).reduce(
    (total, item) => total + refundFor(item, Number(returnQtys[item.productId]) || 0),
    0
  );

  const handleSelectOrder = (o) => {
    setSelectedOrder(o);
    setReturnQtys({});
  };

  const handleQtyChange = (productId, qty) => {
    const item = selectedOrder.lineItems.find((i) => i.productId === productId);
    if (!item) return;
    const max = maxReturnable(item);
    const clamped = Math.max(0, Math.min(max, Number(qty) || 0));
    setReturnQtys((prev) => ({ ...prev, [productId]: clamped }));
  };

  const handleProcessReturn = async () => {
    const items = (selectedOrder?.lineItems || [])
      .filter((i) => Number(returnQtys[i.productId]) > 0)
      .map((i) => ({
        productId: i.productId,
        quantity: Number(returnQtys[i.productId]),
      }));
    if (items.length === 0) {
      toast({
        title: "No items selected",
        description: "Select at least one item to return.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await api.functions.invoke("processReturn", {
        originalOrderId: selectedOrder.id,
        items,
        reason,
        reasonNotes,
        refundMethod,
        date: today(),
      });
      toast({
        title: "Return processed",
        description: `Refund: ${money(res.data.returnRecord.totalRefund)}`,
      });
      const returnRecord = res.data.returnRecord;
      setSelectedOrder(null);
      setReturnQtys({});
      setReasonNotes("");
      setSearch("");
      load();
      if (returnRecord) setPreviewReturn(returnRecord);
    } catch (e) {
      toast({
        title: "Return failed",
        description: e.message || "Could not process the return.",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  const toReturnOrder = (r) => ({
    receiptNo: r.id?.slice(-8) || "",
    date: r.date,
    customerName: r.customerName,
    lineItems: (r.items || []).map((i) => ({
      productName: i.productName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.refundAmount,
    })),
    subtotal: r.totalRefund,
    discount: 0,
    tax: 0,
    totalRevenue: r.totalRefund,
    cashAmount: r.refundMethod === "cash" ? r.totalRefund : 0,
    cardAmount: 0,
    mobileAmount: 0,
    totalPaid: r.totalRefund,
    changeDue: 0,
    paymentStatus: "paid",
  });


  return (
    <div className="space-y-6">
      <Panel
        title="Process a Return"
        subtitle="Search for the original sale, select items to return"
      >
        <div className="mb-4">
          <Label className="text-xs text-muted-foreground">
            Search original sale
          </Label>
          <div className="mt-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by receipt #, customer, or date…"
            />
          </div>
        </div>

        {search && !selectedOrder && (
          <div className="mb-4 space-y-2">
            {matchedOrders.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No matching sales found.
              </div>
            ) : (
              matchedOrders.slice(0, 10).map((o) => (
                <button
                  key={o.id}
                  onClick={() => handleSelectOrder(o)}
                  className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left transition-colors hover:bg-muted/40"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      Receipt #{o.receiptNo} — {o.customerName || "Walk-in"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {o.date} · {o.lineItems?.length || 0} items ·{" "}
                      {money(o.totalRevenue)}
                    </div>
                  </div>
                  <Search className="h-4 w-4 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        )}

        {selectedOrder && (
          <div>
            <div className="mb-4 flex items-center justify-between rounded-xl bg-muted/50 p-3">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Receipt #{selectedOrder.receiptNo} —{" "}
                  {selectedOrder.customerName || "Walk-in"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {selectedOrder.date}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedOrder(null);
                  setReturnQtys({});
                }}
              >
                Change
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-4">Item</th>
                    <th className="py-2 pr-4 text-right">Sold</th>
                    <th className="py-2 pr-4 text-right">Returned</th>
                    <th className="py-2 pr-4 text-right">Returnable</th>
                    <th className="py-2 pr-4 text-right">Return qty</th>
                    <th className="py-2 pr-4 text-right">Refund</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.lineItems || []).map((item) => {
                    const max = maxReturnable(item);
                    const qty = Number(returnQtys[item.productId]) || 0;
                    return (
                      <tr
                        key={item.productId}
                        className="border-b border-border/50 last:border-0"
                      >
                        <td className="py-3 pr-4 font-medium text-foreground">
                          {item.productName}
                        </td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">
                          {item.quantity}
                        </td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">
                          {returnedQtys[item.productId] || 0}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          {max === 0 ? (
                            <span className="text-negative">0</span>
                          ) : (
                            max
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label={"Return quantity for " + item.productName}
                            max={max}
                            value={qty || ""}
                            onChange={(e) =>
                              handleQtyChange(item.productId, e.target.value)
                            }
                            disabled={max === 0}
                            placeholder="0"
                            className="h-8 w-16 rounded-md border border-border bg-card px-2 text-right text-sm focus:border-primary focus:outline-none disabled:opacity-40"
                          />
                        </td>
                        <td className="py-3 pr-4 text-right font-medium">
                          {money(refundFor(item, qty))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="return-reason" className="text-xs text-muted-foreground">Reason</Label>
                <GlassSelect
                  id="return-reason"
                  className="h-9 mt-1"
                  value={reason}
                  onValueChange={setReason}
                >
                  <GlassSelectOption value="Damaged">Damaged</GlassSelectOption>
                  <GlassSelectOption value="Wrong item">Wrong item</GlassSelectOption>
                  <GlassSelectOption value="Customer changed mind">Customer changed mind</GlassSelectOption>
                  <GlassSelectOption value="Other">Other</GlassSelectOption>
                </GlassSelect>
              </div>
              <div>
                <Label htmlFor="return-refund-method" className="text-xs text-muted-foreground">
                  Refund method
                </Label>
                <GlassSelect
                  id="return-refund-method"
                  className="h-9 mt-1"
                  value={refundMethod}
                  onValueChange={setRefundMethod}
                >
                  <GlassSelectOption value="cash">Cash</GlassSelectOption>
                  <GlassSelectOption value="bank">Bank</GlassSelectOption>
                  <GlassSelectOption value="card">Card</GlassSelectOption>
                  <GlassSelectOption value="mobile">Mobile</GlassSelectOption>
                  <GlassSelectOption value="credit">Store credit</GlassSelectOption>
                </GlassSelect>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Notes</Label>
                <Input
                  className="mt-1 h-9"
                  value={reasonNotes}
                  onChange={(e) => setReasonNotes(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-negative/10 px-4 py-3">
              <div>
                <div className="text-xs text-muted-foreground">Total refund</div>
                <div className="text-xl font-bold text-negative">
                  {money(totalRefund)}
                </div>
              </div>
              <Button
                onClick={handleProcessReturn}
                disabled={!Object.values(returnQtys).some((qty) => qty > 0) || saving}
                className="rounded-xl px-6"
              >
                <RotateCcw className="h-4 w-4" />{" "}
                {saving ? "Processing…" : "Process return"}
              </Button>
            </div>
          </div>
        )}

        {!search && !selectedOrder && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Search for a sale above to start a return.
          </div>
        )}
      </Panel>

      <Panel title="Returns History">
        {returns.length === 0 ? (
          <EmptyState
            title="No returns yet"
            description="Processed returns will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Return ID</th>
                  <th className="py-2 pr-4">Original #</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4 text-right">Refund</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40"
                  >
                    <td className="py-3 pr-4 tabular-nums text-xs">
                      #{r.id?.slice(-6)}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-xs text-muted-foreground">
                      #{r.originalReceiptNo || "—"}
                    </td>
                    <td className="py-3 pr-4 text-foreground">
                      {r.customerName || "Walk-in"}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{r.date}</td>
                    <td className="py-3 pr-4 text-right font-medium text-negative">
                      {money(r.totalRefund)}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {r.reason}
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => setPreviewReturn(r)}
                        className="text-muted-foreground transition-colors hover:text-primary"
                        title="Print return receipt"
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

      <PrintPreviewDialog
        open={!!previewReturn}
        onClose={() => setPreviewReturn(null)}
        order={previewReturn ? toReturnOrder(previewReturn) : null}
        branch={branch}
        settings={settings}
        type="invoice"
      />
    </div>
  );
}