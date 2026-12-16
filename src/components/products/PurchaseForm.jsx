import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { today } from "@/lib/format";

export default function PurchaseForm({ products, onDone }) {
  const [form, setForm] = useState({ date: today(), productId: "", quantity: "", unitCost: "", supplier: "", paymentMethod: "cash" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.functions.invoke("recordPurchase", form);
      setForm({ ...form, productId: "", quantity: "", unitCost: "", supplier: "" });
      onDone();
    } catch (err) {
      setError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="purchase-date">Date</Label><DateInput id="purchase-date" className="h-10" value={form.date} onValueChange={(date) => set("date", date)} required /></div>
      <div>
        <Label htmlFor="purchase-productId">Product</Label>
        <GlassSelect id="purchase-productId" className="h-10" value={form.productId} onValueChange={(value) => set("productId", value)} placeholder="Select product" required>
          {products.map((p) => <GlassSelectOption key={p.id} value={p.id}>{p.name}</GlassSelectOption>)}
        </GlassSelect>
      </div>
      <div><Label htmlFor="purchase-quantity">Quantity</Label><Input id="purchase-quantity" type="number" min="0.000001" step="any" className="h-10" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} required /></div>
      <div><Label htmlFor="purchase-unitCost">Unit cost</Label><Input id="purchase-unitCost" type="number" min="0" step="any" className="h-10" value={form.unitCost} onChange={(e) => set("unitCost", e.target.value)} /></div>
      <div><Label htmlFor="purchase-supplier">Supplier</Label><Input id="purchase-supplier" className="h-10" value={form.supplier} onChange={(e) => set("supplier", e.target.value)} /></div>
      <div>
        <Label htmlFor="purchase-paymentMethod">Payment method</Label>
        <GlassSelect id="purchase-paymentMethod" className="h-10" value={form.paymentMethod} onValueChange={(value) => set("paymentMethod", value)}>
          <GlassSelectOption value="cash">Cash</GlassSelectOption><GlassSelectOption value="bank">Bank</GlassSelectOption><GlassSelectOption value="card">Card</GlassSelectOption><GlassSelectOption value="mobile">Mobile</GlassSelectOption><GlassSelectOption value="other">Other</GlassSelectOption>
        </GlassSelect>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={saving} className="px-5">{saving ? "Saving…" : "Record purchase"}</Button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p> : null}
    </form>
  );
}
