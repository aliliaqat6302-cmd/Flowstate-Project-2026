import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Play, Trash2 } from "lucide-react";
import { money } from "@/lib/format";

export default function HeldOrdersDialog({
  open,
  onClose,
  orders,
  onResume,
  onDelete,
}) {
  const orderTotal = (o) => {
    const sub = (o.cart || []).reduce(
      (a, i) => a + i.quantity * i.unitPrice * (1 - (Number(i.discountPct) || 0) / 100),
      0
    );
    return Math.max(
      0,
      sub - (Number(o.discount) || 0) + (Number(o.tax) || 0) + (Number(o.shipping) || 0)
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Held Invoices ({orders.length})</DialogTitle>
          <DialogDescription>Resume or discard a sale held in this workspace.</DialogDescription>
        </DialogHeader>
        {orders.length === 0 ? (
          <div className="py-10 text-center">
            <div className="text-sm font-medium text-foreground">
              No held invoices
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Park a sale with the Hold button to see it here.
            </div>
          </div>
        ) : (
          <div className="max-h-[60vh] space-y-2 overflow-y-auto">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-xl border border-border p-3 transition-colors hover:bg-muted/30"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {o.customer?.name || o.walkInName || "Walk-in customer"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(o.heldAt).toLocaleString()} · {o.cart?.length || 0}{" "}
                    items · {money(orderTotal(o))}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button size="sm" onClick={() => onResume(o)}>
                    <Play className="h-3.5 w-3.5" /> Resume
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Discard held invoice"
                    onClick={() => onDelete(o.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}