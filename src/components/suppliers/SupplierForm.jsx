import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SupplierForm({ onDone, initial = null }) {
  const [form, setForm] = useState(
    initial || { name: "", email: "", phone: "", ntnNo: "", taxVat: "", balancePayable: "", address: "", status: "active" }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = { ...form, balancePayable: Number(form.balancePayable) || 0 };
      if (initial?.id) {
        await api.entities.Supplier.update(initial.id, data);
      } else {
        await api.entities.Supplier.create(data);
      }
      onDone();
    } catch (err) {
      setError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const f = "h-10";
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="supplier-name">Name</Label><Input id="supplier-name" className={f} value={form.name} onChange={(e) => set("name", e.target.value)} required /></div>
      <div><Label htmlFor="supplier-email">Email</Label><Input id="supplier-email" type="email" className={f} value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
      <div><Label htmlFor="supplier-phone">Phone</Label><Input id="supplier-phone" className={f} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
      <div><Label htmlFor="supplier-ntnNo">NTN No.</Label><Input id="supplier-ntnNo" className={f} value={form.ntnNo} onChange={(e) => set("ntnNo", e.target.value)} /></div>
      <div><Label htmlFor="supplier-taxVat">Tax / VAT %</Label><Input id="supplier-taxVat" type="number" step="any" className={f} value={form.taxVat} onChange={(e) => set("taxVat", e.target.value)} /></div>
      <div><Label htmlFor="supplier-balancePayable">Balance payable</Label><Input id="supplier-balancePayable" type="number" step="any" className={f} value={form.balancePayable} onChange={(e) => set("balancePayable", e.target.value)} /></div>
      <div className="sm:col-span-2"><Label htmlFor="supplier-address">Address</Label><Input id="supplier-address" className={f} value={form.address} onChange={(e) => set("address", e.target.value)} /></div>
      <div>
        <Label htmlFor="supplier-status">Status</Label>
        <GlassSelect id="supplier-status" className="h-10" value={form.status} onValueChange={(value) => set("status", value)}>
          <GlassSelectOption value="active">Active</GlassSelectOption><GlassSelectOption value="inactive">Inactive</GlassSelectOption>
        </GlassSelect>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={saving} className="px-5">
          {saving ? "Saving…" : initial?.id ? "Update supplier" : "Add supplier"}
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p> : null}
    </form>
  );
}
