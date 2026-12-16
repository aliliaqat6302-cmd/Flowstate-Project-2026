import { useEffect, useState } from "react";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import StatCard from "@/components/ui-kit/StatCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import { money } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [movementSearch, setMovementSearch] = useState("");

  useEffect(() => {
    (async () => {
      const [p, m, pur] = await Promise.all([
        api.entities.Product.list("-created_date", 200),
        api.entities.InventoryMovement.list("-date", 300),
        api.entities.Purchase.list("-date", 100),
      ]);
      setProducts(p); setMovements(m); setPurchases(pur);
    })();
  }, []);

  const totalProducts = products.length;
  const lowStockProducts = products.filter((p) => Number(p.currentStock) <= 5);
  const inventoryValue = products.reduce((a, p) => a + (Number(p.currentStock) || 0) * (Number(p.costPrice) || 0), 0);

  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const pendingPurchases = purchases.filter((p) => (p.date || "") >= cutoffStr);
  const pendingTotal = pendingPurchases.reduce((a, p) => a + (Number(p.totalAmount) || 0), 0);

  const recentlyReceived = movements.filter((m) => m.movementType === "in").slice(0, 8);

  const rows = products.map((p) => {
    const mine = movements.filter((m) => m.productId === p.id);
    const stockIn = mine.filter((m) => m.movementType === "in").reduce((a, m) => a + (Number(m.quantity) || 0), 0);
    const stockOut = mine.filter((m) => m.movementType === "out").reduce((a, m) => a + (Number(m.quantity) || 0), 0);
    return { ...p, stockIn, stockOut };
  });
  const filteredRows = rows.filter((r) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (r.name || "").toLowerCase().includes(q) || (r.sku || "").toLowerCase().includes(q);
  });
  const filteredMovements = movements.filter((m) => {
    const q = movementSearch.trim().toLowerCase();
    if (!q) return true;
    return (m.productName || "").toLowerCase().includes(q) || (m.note || "").toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader title="Inventory" description="Track stock levels, adjustments and movement history." />

      {/* Intelligence signals */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Products" value={totalProducts} isMoney={false} hint="Active SKUs" />
        <StatCard label="Low Stock Items" value={lowStockProducts.length} isMoney={false} hint="At or below 5 units" tone={lowStockProducts.length > 0 ? "negative" : "default"} />
        <StatCard label="Inventory Value" value={inventoryValue} hint="At cost" />
        <StatCard label="Recent Purchases" value={pendingPurchases.length} isMoney={false} hint={`${money(pendingTotal)} · last 30d`} />
      </div>

      {/* Low Stock + Recently Received */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel title="Low Stock Alert" subtitle="Products at or below 5 units">
          {lowStockProducts.length === 0 ? (
            <EmptyState title="All stock healthy" description="No products below the low-stock threshold." />
          ) : (
            <div className="space-y-2">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-negative/5 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.sku || "no SKU"}</div>
                  </div>
                  <div className="ml-2 shrink-0 text-right">
                    <div className="text-sm font-bold text-negative">{p.currentStock} left</div>
                    <div className="text-xs text-muted-foreground">{money((Number(p.currentStock) || 0) * (Number(p.costPrice) || 0))} value</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Recently Received Stock" subtitle="Latest inventory inflows">
          {recentlyReceived.length === 0 ? (
            <EmptyState title="No recent receipts" description="Stock purchases will appear here." />
          ) : (
            <div className="space-y-2">
              {recentlyReceived.map((m) => (
                <div key={m.id} className="flex items-center justify-between border-b border-border/50 pb-2 text-sm last:border-0">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{m.productName}</div>
                    <div className="text-xs text-muted-foreground">{m.date} · {m.note || "Stock in"}</div>
                  </div>
                  <div className="ml-2 shrink-0 text-right">
                    <div className="font-medium text-positive">+{m.quantity}</div>
                    <div className="text-xs text-muted-foreground">bal {m.balanceAfter}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Stock Summary Table */}
      <Panel title="Stock Summary" className="mt-8">
        {rows.length > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <SearchInput value={productSearch} onChange={setProductSearch} placeholder="Search by product name or SKU…" />
            <span className="shrink-0 text-xs text-muted-foreground">{filteredRows.length} of {rows.length}</span>
          </div>
        )}
        {rows.length === 0 ? (
          <EmptyState title="No products" description="Add products to start tracking stock." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Product</th><th className="py-2 pr-4 text-right">Opening</th><th className="py-2 pr-4 text-right">Stock in</th>
                  <th className="py-2 pr-4 text-right">Stock out</th><th className="py-2 pr-4 text-right">Closing</th><th className="py-2 text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((r) => (
                  <tr key={r.id} className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-4 font-medium text-foreground">{r.name}</td>
                    <td className="py-3 pr-4 text-right text-muted-foreground">{r.openingStock}</td>
                    <td className="py-3 pr-4 text-right text-positive">{r.stockIn}</td>
                    <td className="py-3 pr-4 text-right text-negative">{r.stockOut}</td>
                    <td className={`py-3 pr-4 text-right font-medium ${Number(r.currentStock) <= 5 ? "text-negative" : ""}`}>{r.currentStock}</td>
                    <td className="py-3 text-right">{money((Number(r.currentStock) || 0) * (Number(r.costPrice) || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Movement History */}
      <Panel title="Movement History" className="mt-8">
        {movements.length > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <SearchInput value={movementSearch} onChange={setMovementSearch} placeholder="Search by product or note…" />
            <span className="shrink-0 text-xs text-muted-foreground">{filteredMovements.length} of {movements.length}</span>
          </div>
        )}
        {movements.length === 0 ? (
          <EmptyState title="No movements yet" description="Purchases and sales will show here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Product</th><th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Qty</th><th className="py-2 pr-4 text-right">Unit cost</th><th className="py-2 pr-4 text-right">Balance</th><th className="py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.map((m) => (
                  <tr key={m.id} className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-4 text-muted-foreground">{m.date}</td>
                    <td className="py-3 pr-4 font-medium text-foreground">{m.productName}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${m.movementType === "in" ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"}`}>{m.movementType}</span>
                    </td>
                    <td className="py-3 pr-4 text-right">{m.quantity}</td>
                    <td className="py-3 pr-4 text-right text-muted-foreground">{money(m.unitCost)}</td>
                    <td className="py-3 pr-4 text-right">{m.balanceAfter}</td>
                    <td className="py-3 text-muted-foreground">{m.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
