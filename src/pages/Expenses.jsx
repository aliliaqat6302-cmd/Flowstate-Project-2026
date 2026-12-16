import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useState } from "react";
import { api } from "@/api/client";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { money, today } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

const initialForm = () => ({ date: today(), amount: "", category: "", description: "", productId: "", paymentMethod: "cash", party: "" });

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    const [e, p] = await Promise.all([
      api.entities.Expense.list("-date", 300),
      api.entities.Product.list("-created_date", 200),
    ]);
    setExpenses(e); setProducts(p);
  };
  useEffect(() => { load(); }, []);

  function changeFormOpen(open) {
    if (!open && saving) return;
    if (!open) {
      setForm(initialForm());
      setFormError("");
    }
    setFormOpen(open);
  }

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await api.functions.invoke("recordExpense", form);
      setForm(initialForm());
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const byCategory = expenses.reduce((acc, e) => {
    const k = e.category || "general";
    acc[k] = (acc[k] || 0) + (Number(e.amount) || 0);
    return acc;
  }, {});
  const total = expenses.reduce((a, e) => a + (Number(e.amount) || 0), 0);
  const filtered = expenses.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (e.category || "").toLowerCase().includes(q) || (e.description || "").toLowerCase().includes(q) || (e.productName || "").toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader title="Expenses" description="Every expense creates a matching cash outflow."
        action={
          <ActionSheet title="Record expense" description="Add an expense and its matching cash outflow." open={formOpen} onOpenChange={changeFormOpen}>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="expenses-date">Date</Label><DateInput id="expenses-date" className="h-10" value={form.date} onValueChange={(date) => setForm({ ...form, date: date })} required /></div>
              <div><Label htmlFor="expenses-amount">Amount</Label><Input id="expenses-amount" type="number" min="0.01" step="any" className="h-10" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div>
              <div><Label htmlFor="expenses-category">Category</Label><Input id="expenses-category" className="h-10" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. transport" /></div>
              <div>
                <Label htmlFor="expenses-productId">Product (optional)</Label>
                <GlassSelect id="expenses-productId" className="h-10" value={form.productId} onValueChange={(value) => setForm({ ...form, productId: value })}>
                  <GlassSelectOption value="">None</GlassSelectOption>
                  {products.map((p) => <GlassSelectOption key={p.id} value={p.id}>{p.name}</GlassSelectOption>)}
                </GlassSelect>
              </div>
              <div className="sm:col-span-2"><Label htmlFor="expenses-description">Description</Label><Input id="expenses-description" className="h-10" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label htmlFor="expenses-party">Paid to</Label><Input id="expenses-party" className="h-10" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} /></div>
              <div>
                <Label htmlFor="expenses-paymentMethod">Method</Label>
                <GlassSelect id="expenses-paymentMethod" className="h-10" value={form.paymentMethod} onValueChange={(value) => setForm({ ...form, paymentMethod: value })}>
                  <GlassSelectOption value="cash">Cash</GlassSelectOption><GlassSelectOption value="bank">Bank</GlassSelectOption><GlassSelectOption value="card">Card</GlassSelectOption><GlassSelectOption value="mobile">Mobile</GlassSelectOption><GlassSelectOption value="other">Other</GlassSelectOption>
                </GlassSelect>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saving} className="px-5">{saving ? "Saving…" : "Record expense"}</Button>
                <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={() => changeFormOpen(false)}>Discard</Button>
              </div>
              {formError ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{formError}</p> : null}
            </form>
          </ActionSheet>
        }
      />

      <Panel title="By category" subtitle={`Total ${money(total)}`} className="mb-8">
        {Object.keys(byCategory).length === 0 ? (
          <EmptyState title="No expenses yet" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(byCategory).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-muted/50 px-4 py-3">
                <div className="text-xs capitalize text-muted-foreground">{k}</div>
                <div className="text-lg font-semibold text-foreground">{money(v)}</div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="All expenses">
        {expenses.length > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search category, description…" />
            <span className="shrink-0 text-xs text-muted-foreground">{filtered.length} of {expenses.length}</span>
          </div>
        )}
        {expenses.length === 0 ? (
          <EmptyState title="No expenses recorded" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Category</th><th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Description</th><th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id} className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-4 text-muted-foreground">{e.date}</td>
                    <td className="py-3 pr-4 capitalize text-foreground">{e.category}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{e.productName || "—"}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{e.description || "—"}</td>
                    <td className="py-3 text-right font-medium text-negative">{money(e.amount)}</td>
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
