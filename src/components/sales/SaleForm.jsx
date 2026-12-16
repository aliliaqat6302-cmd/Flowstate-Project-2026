import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import CustomerNameInput from "@/components/sales/CustomerNameInput";
import { Label } from "@/components/ui/label";
import { money, today } from "@/lib/format";

export default function SaleForm({ products, customers, onDone }) {
  const [form, setForm] = useState({
    date: today(), productId: "", customerName: "", quantity: "", unitPrice: "", sellingExpense: "", paymentStatus: "paid", paymentMethod: "cash", amountPaid: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const product = products.find((p) => p.id === form.productId);
  const qty = Number(form.quantity) || 0;
  const revenue = qty * (Number(form.unitPrice) || 0);
  const cost = qty * (Number(product?.costPrice) || 0);
  const profit = revenue - cost - (Number(form.sellingExpense) || 0);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.functions.invoke("recordSale", form);
      setForm({ ...form, productId: "", customerName: "", quantity: "", unitPrice: "", sellingExpense: "", amountPaid: "" });
      onDone();
    } catch (err) {
      setError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const field = "h-10";
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="sale-date">Date</Label><DateInput id="sale-date" className={field} value={form.date} onValueChange={(date) => set("date", date)} required /></div>
      <div>
        <Label htmlFor="sale-productId">Product</Label>
        <GlassSelect id="sale-productId" className="h-10" value={form.productId} onValueChange={(value) => set("productId", value)} placeholder="Select product" required>
          {products.map((p) => <GlassSelectOption key={p.id} value={p.id}>{p.name} — stock {p.currentStock}</GlassSelectOption>)}
        </GlassSelect>
      </div>
      <div>
        <Label htmlFor="sale-customerName">Customer</Label>
        <CustomerNameInput value={form.customerName} onValueChange={(value) => set("customerName", value)} customers={customers} />
      </div>
      <div><Label htmlFor="sale-quantity">Quantity</Label><Input id="sale-quantity" type="number" min="0.000001" step="any" className={field} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} required /></div>
      <div><Label htmlFor="sale-unitPrice">Unit price</Label><Input id="sale-unitPrice" type="number" min="0" step="any" className={field} value={form.unitPrice} onChange={(e) => set("unitPrice", e.target.value)} required /></div>
      <div><Label htmlFor="sale-sellingExpense">Selling expense</Label><Input id="sale-sellingExpense" type="number" min="0" step="any" className={field} value={form.sellingExpense} onChange={(e) => set("sellingExpense", e.target.value)} /></div>
      <div>
        <Label htmlFor="sale-paymentStatus">Payment status</Label>
        <GlassSelect id="sale-paymentStatus" className="h-10" value={form.paymentStatus} onValueChange={(value) => set("paymentStatus", value)}>
          <GlassSelectOption value="paid">Paid</GlassSelectOption><GlassSelectOption value="partial">Partial</GlassSelectOption><GlassSelectOption value="unpaid">Unpaid</GlassSelectOption>
        </GlassSelect>
      </div>
      <div>
        <Label htmlFor="sale-paymentMethod">Payment method</Label>
        <GlassSelect id="sale-paymentMethod" className="h-10" value={form.paymentMethod} onValueChange={(value) => set("paymentMethod", value)}>
          <GlassSelectOption value="cash">Cash</GlassSelectOption><GlassSelectOption value="bank">Bank</GlassSelectOption><GlassSelectOption value="card">Card</GlassSelectOption><GlassSelectOption value="mobile">Mobile</GlassSelectOption><GlassSelectOption value="other">Other</GlassSelectOption>
        </GlassSelect>
      </div>
      {form.paymentStatus === "partial" && (
        <div>
          <Label htmlFor="sale-amount-paid">Amount received</Label>
          <Input id="sale-amount-paid" type="number" min="0.01" step="any" className={field} value={form.amountPaid} onChange={(e) => set("amountPaid", e.target.value)} required />
        </div>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted/50 px-4 py-3 text-sm">
        <span className="text-muted-foreground">Revenue <b className="text-foreground">{money(revenue)}</b></span>
        <span className="text-muted-foreground">Cost of sales <b className="text-foreground">{money(cost)}</b></span>
        <span className="text-muted-foreground">Profit <b className={profit >= 0 ? "text-positive" : "text-negative"}>{money(profit)}</b></span>
        <Button type="submit" disabled={saving} className="px-5">
          {saving ? "Saving…" : "Record sale"}
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p> : null}
    </form>
  );
}
