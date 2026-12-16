import { useState, useRef } from "react";
import { Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { money } from "@/lib/format";

export default function ProductSearch({ products, onAdd }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const search = query.trim().toLowerCase();
  const filtered = products.filter((product) =>
    product.name.toLowerCase().includes(search) || (product.sku || "").toLowerCase().includes(search)
  );

  function clearSearch() {
    setQuery("");
    inputRef.current?.focus();
  }

  function handleKey(event) {
    if (event.key !== "Enter" || !search) return;
    const match = filtered.find((product) => product.sku?.toLowerCase() === search) || (filtered.length === 1 ? filtered[0] : null);
    if (match && Number(match.currentStock) > 0) {
      onAdd(match);
      clearSearch();
    }
  }

  return (
    <Panel>
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          ref={inputRef}
          type="search"
          aria-label="Search products"
          placeholder="Search products or scan a SKU"
          className="h-11 pl-9 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKey}
        />
        {query ? (
          <button type="button" onClick={clearSearch} className="flow-icon-button absolute right-1 top-1/2 -translate-y-1/2" aria-label="Clear search">
            <X aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          title={query ? "No matching products" : "No products in the catalog"}
          description={query ? "Try a different name or SKU." : "Add a product before you start a sale."}
          action={query ? null : <Link to="/products" className="flow-text-link">Go to Products</Link>}
        />
      ) : (
        <>
          <div className="pos-product-row pos-product-heading" aria-hidden="true">
            <span>Product</span><span>Stock</span><span>Price</span>
          </div>
          <ul className="max-h-[495px] overflow-y-auto">
            {filtered.map((product) => (
              <li key={product.id}>
                <button type="button" onClick={() => onAdd(product)} disabled={Number(product.currentStock) <= 0} className="pos-product-row">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flow-item-mark" aria-hidden="true">{product.name.trim().slice(0, 2)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{product.name}</span>
                      {product.sku ? <span className="block truncate text-xs text-muted-foreground">{product.sku}</span> : null}
                    </span>
                  </span>
                  <span className={Number(product.currentStock) <= 5 ? "flow-negative" : "text-muted-foreground"}>{product.currentStock}</span>
                  <span className="font-semibold">{money(Number(product.sellingPrice) || Number(product.costPrice) || 0)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="pt-3 text-xs text-muted-foreground">{filtered.length} {filtered.length === 1 ? "product" : "products"}</p>
        </>
      )}
    </Panel>
  );
}
