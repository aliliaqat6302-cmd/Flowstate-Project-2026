import { useEffect, useState } from "react";
import { api } from "@/api/client";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import StatCard from "@/components/ui-kit/StatCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import SupplierForm from "@/components/suppliers/SupplierForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Pencil, Trash2 } from "lucide-react";
import { money } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => setSuppliers(await api.entities.Supplier.list("-created_date", 200));
  useEffect(() => { load(); }, []);

  const total = suppliers.length;
  const active = suppliers.filter((s) => s.status === "active").length;
  const payable = suppliers.reduce((a, s) => a + (Number(s.balancePayable) || 0), 0);
  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (s.name || "").toLowerCase().includes(q) || (s.phone || "").toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q);
  });

  const remove = async (s) => {
    if (!confirm(`Delete ${s.name}?`)) return;
    await api.entities.Supplier.delete(s.id);
    load();
  };

  return (
    <div>
      <PageHeader title="Suppliers" description="Track vendor details, tax info, and balances payable."
        action={
          <ActionSheet title="Add supplier" description="Save contact, tax and payable information." open={formOpen} onOpenChange={setFormOpen}>
            <SupplierForm onDone={() => { setFormOpen(false); load(); }} />
          </ActionSheet>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total suppliers" value={total} isMoney={false} />
        <StatCard label="Active suppliers" value={active} isMoney={false} />
        <StatCard label="Pending payable" value={payable} tone="negative" />
      </div>

      

      {suppliers.length > 0 && (
        <div className="mb-6 flex items-center justify-between gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, phone, or email…" />
          <span className="shrink-0 text-xs text-muted-foreground">{filtered.length} of {suppliers.length}</span>
        </div>
      )}
      {suppliers.length === 0 ? (
        <EmptyState title="No suppliers yet" description="Add a vendor to start tracking purchases and balances." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description="No suppliers match your search." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((s) => (
            <Panel key={s.id} title={s.name} subtitle={[s.email, s.phone].filter(Boolean).join(" · ") || "No contact"}>
              <div className="flex items-start justify-between">
                <div className="space-y-1 text-sm">
                  <div className="text-muted-foreground">NTN: <span className="text-foreground">{s.ntnNo || "—"}</span></div>
                  <div className="text-muted-foreground">Tax/VAT: <span className="text-foreground">{s.taxVat ? `${s.taxVat}%` : "—"}</span></div>
                  <div className="text-muted-foreground">Address: <span className="text-foreground">{s.address || "—"}</span></div>
                  <div className="text-muted-foreground">Balance: <span className={`font-medium ${(Number(s.balancePayable) || 0) > 0 ? "text-negative" : "text-positive"}`}>{money(s.balancePayable)}</span></div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${s.status === "active" ? "bg-positive/10 text-positive" : "bg-muted text-muted-foreground"}`}>{s.status}</span>
                  <div className="flex gap-1">
                    <button aria-label={"Edit " + s.name} onClick={() => setEditing(s)} className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                    <button aria-label={"Delete " + s.name} onClick={() => remove(s)} className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit supplier</DialogTitle><DialogDescription>Update contact, tax and payable details.</DialogDescription></DialogHeader>
          <SupplierForm initial={editing} onDone={() => { setEditing(null); load(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
