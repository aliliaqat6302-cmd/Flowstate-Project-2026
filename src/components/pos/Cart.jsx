import { Trash2, Minus, Plus } from "lucide-react";
import { money } from "@/lib/format";

export default function Cart({ items, onQtyChange, onRemove }) {
  const subtotal = items.reduce((a, i) => a + i.quantity * i.unitPrice, 0);
  return (
    <div className="space-y-2">
      {items.length === 0 ? (
        <div className="py-8 text-center text-sm text-muted-foreground">Cart is empty — tap a product to start</div>
      ) : (
        items.map((item) => (
          <div key={item.productId} className="flex items-center gap-2 rounded-lg bg-muted/50 p-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-foreground">{item.productName}</div>
              <div className="text-xs text-muted-foreground">{money(item.unitPrice)} each</div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onQtyChange(item.productId, item.quantity - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-bold">{item.quantity}</span>
              <button
                onClick={() => onQtyChange(item.productId, item.quantity + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="w-20 text-right text-sm font-bold text-foreground">{money(item.quantity * item.unitPrice)}</div>
            <button
              onClick={() => onRemove(item.productId)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-negative/10 hover:text-negative"
              aria-label="Remove item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))
      )}
      <div className="flex justify-between border-t border-border pt-3 text-sm font-semibold">
        <span>Subtotal</span>
        <span>{money(subtotal)}</span>
      </div>
    </div>
  );
}