import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useNavigate } from "react-router-dom";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Button } from "@/components/ui/button";
import { Play, Trash2 } from "lucide-react";
import { loadHeldOrders, removeHeldOrder } from "@/lib/heldOrders";
import { money } from "@/lib/format";

export default function HeldInvoicesTab() {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  const { user } = useAuth();
  const refresh = () => setOrders(loadHeldOrders(user.id));
  useEffect(() => {
    refresh();
  }, []);

  const orderTotal = (o) => {
    const sub = (o.cart || []).reduce(
      (a, i) =>
        a + i.quantity * i.unitPrice * (1 - (Number(i.discountPct) || 0) / 100),
      0
    );
    return Math.max(
      0,
      sub - (Number(o.discount) || 0) + (Number(o.tax) || 0) + (Number(o.shipping) || 0)
    );
  };

  const handleResume = (o) => {
    navigate(`/pos?resume=${o.id}`);
  };

  const handleDelete = (id) => {
    if (!confirm("Discard this held invoice? This cannot be undone.")) return;
    removeHeldOrder(user.id, id);
    refresh();
  };

  return (
    <Panel title="Held Invoices" subtitle="Parked sales — resume or discard">
      {orders.length === 0 ? (
        <EmptyState
          title="No held invoices"
          description="Park a sale from the POS Hold button to see it here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-2 pr-4">Hold ID</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Date held</th>
                <th className="py-2 pr-4 text-right">Items</th>
                <th className="py-2 pr-4 text-right">Total</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40"
                >
                  <td className="py-3 pr-4 tabular-nums text-xs text-muted-foreground">
                    #{o.id}
                  </td>
                  <td className="py-3 pr-4 font-medium text-foreground">
                    {o.customer?.name || o.walkInName || "Walk-in"}
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {new Date(o.heldAt).toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 text-right">{o.cart?.length || 0}</td>
                  <td className="py-3 pr-4 text-right font-medium">
                    {money(orderTotal(o))}
                  </td>
                  <td className="py-3">
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => handleResume(o)}>
                        <Play className="h-3.5 w-3.5" /> Resume
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(o.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}