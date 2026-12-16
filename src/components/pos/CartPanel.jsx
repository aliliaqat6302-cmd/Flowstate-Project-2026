import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { Minus, Plus, Trash2, Pause, ClipboardList, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";

export default function CartPanel({
  items,
  customers,
  customer,
  setCustomer,
  walkInName,
  setWalkInName,
  discount,
  setDiscount,
  shipping,
  setShipping,
  tax,
  setTax,
  subtotal,
  total,
  onQtyChange,
  onDiscountChange,
  onRemove,
  onHold,
  onShowHeld,
  heldCount,
  onCheckout,
  onClear,
  saving,
}) {
  const lineTotal = (i) =>
    i.quantity * i.unitPrice * (1 - (Number(i.discountPct) || 0) / 100);

  const sel =
    "h-9 w-full rounded-lg border border-border bg-card px-3 text-sm transition-colors focus:border-primary focus:outline-none";

  return (
    <div className="flow-glass min-w-0 overflow-hidden">
      {/* Header */}
      <div className="border-b border-border px-4 py-3">
        <h2 className="flow-display-title">Current sale</h2>
      </div>

      {/* Customer section */}
      <div className="border-b border-border px-4 py-3">
        <div className="grid gap-2 min-[360px]:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] sm:grid-cols-2">
          <div>
            <label htmlFor="pos-customer" className="mb-1 block text-xs font-medium text-muted-foreground">
              Customer
            </label>
            <GlassSelect
              id="pos-customer"
              className="h-9"
              value={customer?.id || ""}
              onValueChange={(value) =>
                setCustomer(
                  value
                    ? customers.find((c) => c.id === value)
                    : null
                )
              }
            >
              <GlassSelectOption value="">Walk-in customer</GlassSelectOption>
              {customers.map((c) => (
                <GlassSelectOption key={c.id} value={c.id}>
                  {c.name}
                </GlassSelectOption>
              ))}
            </GlassSelect>
          </div>
          <div>
            <label htmlFor="pos-walk-in" className="mb-1 block text-xs font-medium text-muted-foreground">
              Walk-in name
            </label>
            <input
              type="text" id="pos-walk-in"
              className={`${sel} ${customer ? "opacity-50" : ""}`}
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              placeholder="Optional"
              disabled={!!customer}
            />
          </div>
        </div>
      </div>

      {/* Item table */}
      <div className="px-4 py-3">
        <div className="grid grid-cols-[1fr_80px_48px_64px] gap-2 border-b border-border pb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          <span>Item</span>
          <span className="text-center">Qty</span>
          <span className="text-center">Disc %</span>
          <span className="text-right">Total</span>
        </div>
        <div className="max-h-[260px] overflow-y-auto">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No items yet.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="grid grid-cols-[1fr_80px_48px_64px] gap-2 border-b border-border/50 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-start gap-1.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-foreground">
                      {item.productName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {money(item.unitPrice)}
                    </div>
                  </div>
                  <button
                    onClick={() => onRemove(item.productId)}
                    className="mt-0.5 shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-center gap-0.5">
                  <button
                    onClick={() => onQtyChange(item.productId, item.quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted active:scale-95"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center text-xs font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => onQtyChange(item.productId, item.quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted active:scale-95"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={item.discountPct || ""}
                  onChange={(e) => onDiscountChange(item.productId, e.target.value)}
                  placeholder="0"
                  aria-label={"Discount percent for " + item.productName}
                  className="h-7 w-full rounded-md border border-border bg-card px-1 text-center text-xs focus:border-primary focus:outline-none"
                />
                <div className="text-right font-semibold text-foreground">
                  {money(lineTotal(item))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="space-y-2 border-t border-border px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-medium text-foreground">{money(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">Discount</span>
          <input
            type="number"
            step="any"
            aria-label="Discount"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="0.00"
            className="h-8 w-28 rounded-md border border-border bg-card px-2 text-right text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">Shipping</span>
          <input
            type="number"
            step="any"
            aria-label="Shipping"
            value={shipping}
            onChange={(e) => setShipping(e.target.value)}
            placeholder="0.00"
            className="h-8 w-28 rounded-md border border-border bg-card px-2 text-right text-sm focus:border-primary focus:outline-none"
          />
        </div>
        {Number(tax) > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Tax</span>
            <span className="font-medium text-foreground">{money(Number(tax) || 0)}</span>
          </div>
        )}
        <div className="pos-cart-total flex items-center justify-between border-t pt-3">
          <span>Total</span>
          <span className="tabular-nums">{money(total)}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t p-3 sm:p-4 [&>button]:min-w-0 [&>button]:px-1.5">
        <Button variant="outline" onClick={onHold} disabled={items.length === 0}>
          <Pause aria-hidden="true" />Hold
        </Button>
        <Button variant="outline" onClick={onShowHeld} className="relative">
          <ClipboardList aria-hidden="true" />Held{heldCount > 0 ? " (" + heldCount + ")" : ""}
        </Button>
        <Button variant="ghost" onClick={onClear} disabled={items.length === 0}>
          <X aria-hidden="true" />Clear
        </Button>
        <Button onClick={onCheckout} disabled={items.length === 0 || saving} className="col-span-3 h-11">
          <Check aria-hidden="true" />{saving ? "Processing…" : "Take payment"}
        </Button>
      </div>
    </div>
  );
}
