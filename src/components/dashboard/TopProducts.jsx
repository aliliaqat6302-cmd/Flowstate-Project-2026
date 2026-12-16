import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { money } from "@/lib/format";
import EmptyState from "@/components/ui-kit/EmptyState";

export default function TopProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const sales = await api.entities.Sale.list("-date", 500);
        const byProduct = {};
        sales.forEach((s) => {
          const key = s.productName;
          if (!byProduct[key])
            byProduct[key] = { name: key, qty: 0, revenue: 0 };
          byProduct[key].qty += Number(s.quantity) || 0;
          byProduct[key].revenue += Number(s.totalRevenue) || 0;
        });
        setProducts(
          Object.values(byProduct)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5)
        );
      } catch {
        /* no data */
      }
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (products.length === 0) return <EmptyState title="No sales yet" />;

  return (
    <div className="space-y-3">
      {products.map((p, i) => (
        <div
          key={p.name}
          className="flex items-center justify-between border-b border-border/50 pb-2 text-sm last:border-0"
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
                i === 0
                  ? "bg-accent text-accent-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </div>
            <span className="text-foreground">{p.name}</span>
          </div>
          <div className="text-right">
            <div className="font-medium text-foreground">{money(p.revenue)}</div>
            <div className="text-xs text-muted-foreground">{p.qty} sold</div>
          </div>
        </div>
      ))}
    </div>
  );
}