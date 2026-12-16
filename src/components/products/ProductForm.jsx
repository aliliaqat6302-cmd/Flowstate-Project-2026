import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const fields = [
  { name: "name", label: "Product name", wide: true, required: true },
  { name: "sku", label: "SKU" },
  { name: "unit", label: "Unit", defaultValue: "pcs" },
  { name: "costPrice", label: "Cost price", type: "number" },
  { name: "sellingPrice", label: "Selling price", type: "number" },
  { name: "openingStock", label: "Opening stock", type: "number", wide: true },
];

export default function ProductForm({ product = null, onDone, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const opening = Number(form.openingStock) || 0;
    form.name = String(form.name || "").trim();
    if (!form.name) { setError("Enter a product name."); return; }
    setSaving(true);
    setError("");
    try {
      const details = {
        ...form,
        costPrice: Number(form.costPrice) || 0,
        sellingPrice: Number(form.sellingPrice) || 0,
      };
      if (product) {
        await api.entities.Product.update(product.id, details);
      } else {
        await api.entities.Product.create({ ...details, openingStock: opening, currentStock: opening });
      }
      onDone();
    } catch (err) {
      setError(err.message || "Could not save the product.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-x-3 gap-y-4">
      {fields.filter(({ name }) => !product || name !== "openingStock").map(({ name, label, wide, type = "text", required, defaultValue }) => (
        <div key={name} className={wide ? "col-span-2 flex flex-col gap-1.5" : "flex min-w-0 flex-col gap-1.5"}>
          <Label htmlFor={"product-" + name}>{label}</Label>
          <Input id={"product-" + name} name={name} type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "any" : undefined} required={required} defaultValue={product?.[name] ?? defaultValue} className="h-10" />
        </div>
      ))}
      <div className="col-span-2 flex flex-col gap-1.5">
        <Label htmlFor="product-description">Description</Label>
        <Textarea id="product-description" name="description" rows={4} defaultValue={product?.description} />
      </div>
      {error ? <p role="alert" className="col-span-2 text-sm text-destructive">{error}</p> : null}
      <div className="col-span-2 mt-2 flex flex-col gap-2">
        <Button type="submit" className="h-10" disabled={saving}>{saving ? "Saving…" : product ? "Save changes" : "Add product"}</Button>
        <Button type="button" className="h-10" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
      </div>
    </form>
  );
}
