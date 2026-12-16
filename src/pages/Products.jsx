import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Truck } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import ProductForm from "@/components/products/ProductForm";
import PurchaseForm from "@/components/products/PurchaseForm";
import SearchInput from "@/components/ui-kit/SearchInput";
import { money } from "@/lib/format";

function itemInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
}

export default function Products() {
  const [search, setSearch] = useState("");
  const [productOpen, setProductOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const editTrigger = useRef(null);
  const query = useQuery({
    queryKey: ["product-catalogue"],
    queryFn: () => api.entities.Product.list("-created_date", 200),
  });
  const products = query.data || [];
  const q = search.trim().toLowerCase();
  const filtered = products.filter(({ name, sku }) => name.toLowerCase().includes(q) || (sku || "").toLowerCase().includes(q));
  const stockValue = (product) => (Number(product.currentStock) || 0) * (Number(product.costPrice) || 0);
  const total = products.reduce((sum, item) => sum + stockValue(item), 0);

  function done(close) {
    close(false);
    query.refetch();
  }

  return (
    <>
      <PageHeader title="Products" description="Manage the items you sell and their stock levels." action={
        <>
          <Sheet open={purchaseOpen} onOpenChange={setPurchaseOpen}>
            <SheetTrigger asChild><Button variant="outline"><Truck aria-hidden="true" />Record purchase</Button></SheetTrigger>
            <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
              <SheetHeader className="mb-5">
                <SheetTitle className="flow-display-title">Record purchase</SheetTitle>
                <SheetDescription>Receive stock and record a cash outflow.</SheetDescription>
              </SheetHeader>
              <PurchaseForm products={products} onDone={() => done(setPurchaseOpen)} />
            </SheetContent>
          </Sheet>
          <Sheet open={productOpen} onOpenChange={setProductOpen}>
            <SheetTrigger asChild><Button><Plus aria-hidden="true" />Add product</Button></SheetTrigger>
            <SheetContent className="w-full overflow-y-auto sm:max-w-[430px]">
              <SheetHeader className="mb-6">
                <SheetTitle className="flow-display-title">Add product</SheetTitle>
                <SheetDescription>Create a product and set its opening stock.</SheetDescription>
              </SheetHeader>
              <ProductForm onDone={() => done(setProductOpen)} onCancel={() => setProductOpen(false)} />
            </SheetContent>
          </Sheet>
        </>
      } />
      <Sheet open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[430px]" onCloseAutoFocus={(event) => {
          if (editTrigger.current) {
            event.preventDefault();
            editTrigger.current.focus();
          }
        }}>
          <SheetHeader className="mb-5">
            <SheetTitle className="flow-display-title">Edit product</SheetTitle>
            <SheetDescription>Update catalogue details. Purchases and sales manage stock.</SheetDescription>
          </SheetHeader>
          {editing && <ProductForm key={editing.id} product={editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); query.refetch(); }} />}
        </SheetContent>
      </Sheet>
      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products" />
          {products.length ? <p className="text-sm text-muted-foreground">Stock value <strong className="text-foreground">{money(total)}</strong></p> : null}
        </div>
        {query.isPending ? <Skeleton className="h-28" /> :
          query.isError ? <EmptyState title="Products could not be loaded" action={<Button variant="outline" onClick={() => query.refetch()}>Try again</Button>} /> :
          filtered.length === 0 ? <EmptyState title={q ? "No matching products" : "No products yet"} description={q ? "Try another name or SKU." : "Add your first product to start tracking stock."} /> : (
          <div className="overflow-x-auto">
            <table className="overview-table">
              <thead>
                <tr>
                  <th scope="col">Product</th><th scope="col">SKU</th><th scope="col">Unit</th>
                  <th scope="col" className="whitespace-nowrap">Cost price</th><th scope="col" className="whitespace-nowrap">Selling price</th>
                  <th scope="col">Stock</th><th scope="col">Stock value</th><th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="flex min-w-32 items-center gap-2">
                        <span className="flow-item-mark" aria-hidden="true">{itemInitials(product.name)}</span>
                        <strong className="font-semibold">{product.name}</strong>
                      </div>
                    </td>
                    <td className="text-muted-foreground">{product.sku || "—"}</td>
                    <td className="text-muted-foreground">{product.unit}</td>
                    <td>{money(product.costPrice)}</td>
                    <td>{money(product.sellingPrice)}</td>
                    <td className={Number(product.currentStock) <= 5 ? "flow-negative" : undefined}>{product.currentStock}</td>
                    <td>{money(stockValue(product))}</td>
                    <td><Button variant="ghost" size="icon" aria-label={"Edit " + product.name} onClick={(event) => {
                      editTrigger.current = event.currentTarget;
                      setEditing(product);
                    }}><Pencil aria-hidden="true" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {products.length ? <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Showing {filtered.length} of {products.length} products</p> : null}
      </Panel>
    </>
  );
}
