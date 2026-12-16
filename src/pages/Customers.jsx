import { useEffect, useState } from "react";
import { api } from "@/api/client";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { KeyRound, Pencil, Trash2, Plus } from "lucide-react";
import { money } from "@/lib/format";
import SearchableSelect from "@/components/ui-kit/SearchableSelect";
import SearchInput from "@/components/ui-kit/SearchInput";
import PortalSection from "@/components/customer/PortalSection";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editing, setEditing] = useState(null);
  const [portalCustomer, setPortalCustomer] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", email: "", address: "", unitId: "", categoryId: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [units, setUnits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    const [c, s, u, cat] = await Promise.all([
      api.entities.Customer.list("-created_date", 200),
      api.entities.Sale.list("-date", 500),
      api.entities.Unit.list("-created_date", 100),
      api.entities.Category.list("-created_date", 100),
    ]);
    setCustomers(c);
    setSales(s);
    setUnits(u);
    setCategories(cat);
  };
  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await api.entities.Customer.create(form);
      setForm({ name: "", phone: "", email: "", address: "" });
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (c) => {
    setEditing(c);
    setEditForm({ name: c.name, phone: c.phone || "", email: c.email || "", address: c.address || "", unitId: c.unitId || "", categoryId: c.categoryId || "" });
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    const unit = units.find((u) => u.id === editForm.unitId);
    const cat = categories.find((c) => c.id === editForm.categoryId);
    await api.entities.Customer.update(editing.id, {
      ...editForm,
      unitName: unit?.name || "",
      categoryName: cat?.name || "",
    });
    setSavingEdit(false);
    setEditing(null);
    load();
  };

  const remove = async (c) => {
    if (!confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    await api.entities.Customer.delete(c.id);
    load();
  };

  const historyFor = (name) =>
    sales.filter((s) => (s.customerName || "").toLowerCase() === name.toLowerCase());

  const filteredCustomers = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (c.name || "").toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Manage customers, view spend and purchase history."
        action={<>
          <ActionSheet title="Quick add" description="Save basic contact details for a customer." open={formOpen} onOpenChange={setFormOpen} variant="outline">
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="customers-name">Name</Label>
                <Input id="customers-name" className="h-10" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <Label htmlFor="customers-phone">Phone</Label>
                <Input id="customers-phone" className="h-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="customers-email">Email</Label>
                <Input id="customers-email" className="h-10" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="customers-address">Address</Label>
                <Input id="customers-address" className="h-10" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saving} className="px-5">
                {saving ? "Saving…" : "Add customer"}
                </Button>
              </div>
              {formError ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{formError}</p> : null}
            </form>
          </ActionSheet>
          <Button asChild><Link to="/new-customer"><Plus aria-hidden="true" />New customer</Link></Button>
        </>}
      />

      {customers.length > 0 && (
        <div className="mb-6 flex items-center justify-between gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, phone, or email…" />
          <span className="shrink-0 text-xs text-muted-foreground">{filteredCustomers.length} of {customers.length}</span>
        </div>
      )}
      {customers.length === 0 ? (
        <EmptyState title="No customers yet" description="Add a customer to start tracking purchase history." />
      ) : filteredCustomers.length === 0 ? (
        <EmptyState title="No matches" description="No customers match your search." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {filteredCustomers.map((c) => {
            const history = historyFor(c.name);
            const total = history.reduce((a, s) => a + (Number(s.totalRevenue) || 0), 0);
            return (
              <Panel
                key={c.id}
                title={c.name}
                subtitle={[c.phone, c.email, c.address, c.unitName, c.categoryName].filter(Boolean).join(" · ") || "No contact details"}
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="text-2xl font-semibold tracking-tight text-foreground">
                    {money(total)}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">total spent</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPortalCustomer(c)}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={"Manage sign-in for " + c.name}
                      title="Manage customer sign-in"
                    >
                      <KeyRound className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => openEdit(c)}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label="Edit customer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => remove(c)}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Delete customer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {history.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No purchases yet.</div>
                ) : (
                  <div className="space-y-2">
                    {history.slice(0, 8).map((s) => (
                      <div
                        key={s.id}
                        className="flex justify-between border-b border-border/50 pb-2 text-sm last:border-0"
                      >
                        <span className="text-muted-foreground">
                          {s.date} · {s.productName} × {s.quantity}
                        </span>
                        <span className="font-medium text-foreground">{money(s.totalRevenue)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {portalCustomer && <PortalSection customer={portalCustomer} onClose={() => setPortalCustomer(null)} />}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit customer</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div>
              <Label className="text-xs text-muted-foreground">Name</Label>
              <Input
                className="h-10"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Phone</Label>
              <Input
                className="h-10"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Email</Label>
              <Input
                className="h-10"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Address</Label>
              <Input
                className="h-10"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Unit</Label>
              <div className="mt-1">
                <SearchableSelect
                  value={editForm.unitId}
                  onChange={(val) => setEditForm({ ...editForm, unitId: val })}
                  options={units.map((u) => ({ value: u.id, label: u.name }))}
                  placeholder="Select unit"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Category</Label>
              <div className="mt-1">
                <SearchableSelect
                  value={editForm.categoryId}
                  onChange={(val) => setEditForm({ ...editForm, categoryId: val })}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  placeholder="Select category"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={saveEdit}
              disabled={savingEdit}
              className="px-5"
            >
              {savingEdit ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
