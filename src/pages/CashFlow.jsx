import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/api/client";
import DateRange from "@/components/dashboard/DateRange";
import ActionSheet from "@/components/ui-kit/ActionSheet";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import StatCard from "@/components/ui-kit/StatCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { money, today } from "@/lib/format";
import SearchInput from "@/components/ui-kit/SearchInput";

const initialForm = () => ({ date: today(), direction: "inflow", category: "", amount: "", description: "", party: "", paymentMethod: "cash" });

export default function CashFlow() {
  const [txns, setTxns] = useState([]);
  const [range, setRange] = useState({ from: "", to: "" });
  const [dirFilter, setDirFilter] = useState("all");
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => setTxns(await api.entities.CashTransaction.list("-date", 500));
  useEffect(() => { load(); }, []);

  const inRange = (d) => (!range.from || d >= range.from) && (!range.to || d <= range.to);
  const filtered = useMemo(
    () => {
      const q = search.trim().toLowerCase();
      return txns.filter((t) => inRange(t.date || "") && (dirFilter === "all" || t.direction === dirFilter) && (!q || (t.category || "").toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q) || (t.party || "").toLowerCase().includes(q)));
    },
    [txns, range, dirFilter, search]
  );

  const sum = (arr, dir) => arr.filter((t) => t.direction === dir).reduce((a, t) => a + (Number(t.amount) || 0), 0);
  const ranged = txns.filter((t) => inRange(t.date || ""));
  const before = range.from ? txns.filter((t) => (t.date || "") < range.from) : [];
  const opening = sum(before, "inflow") - sum(before, "outflow");
  const inflow = sum(ranged, "inflow");
  const outflow = sum(ranged, "outflow");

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
      await api.entities.CashTransaction.create({ ...form, amount: Number(form.amount) || 0, category: form.category || "other" });
      setForm(initialForm());
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Cash flow"
        description="Everything that moves in and out of the business."
        action={<>
          <DateRange range={range} onChange={setRange} />
          <ActionSheet title="Add transaction" description="Record money received or paid." open={formOpen} onOpenChange={changeFormOpen}>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="cashflow-date">Date</Label><DateInput id="cashflow-date" className="h-10" value={form.date} onValueChange={(date) => setForm({ ...form, date: date })} required /></div>
              <div>
                <Label htmlFor="cashflow-direction">Direction</Label>
                <GlassSelect id="cashflow-direction" className="h-10" value={form.direction} onValueChange={(value) => setForm({ ...form, direction: value })}>
                  <GlassSelectOption value="inflow">Inflow</GlassSelectOption><GlassSelectOption value="outflow">Outflow</GlassSelectOption>
                </GlassSelect>
              </div>
              <div><Label htmlFor="cashflow-category">Category</Label><Input id="cashflow-category" className="h-10" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. rent" /></div>
              <div><Label htmlFor="cashflow-amount">Amount</Label><Input id="cashflow-amount" type="number" min="0.01" step="any" className="h-10" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div>
              <div><Label htmlFor="cashflow-party">Party</Label><Input id="cashflow-party" className="h-10" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} /></div>
              <div>
                <Label htmlFor="cashflow-paymentMethod">Method</Label>
                <GlassSelect id="cashflow-paymentMethod" className="h-10" value={form.paymentMethod} onValueChange={(value) => setForm({ ...form, paymentMethod: value })}>
                  <GlassSelectOption value="cash">Cash</GlassSelectOption><GlassSelectOption value="bank">Bank</GlassSelectOption><GlassSelectOption value="card">Card</GlassSelectOption><GlassSelectOption value="mobile">Mobile</GlassSelectOption><GlassSelectOption value="other">Other</GlassSelectOption>
                </GlassSelect>
              </div>
              <div className="sm:col-span-2"><Label htmlFor="cashflow-description">Description</Label><Input id="cashflow-description" className="h-10" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saving} className="px-5">{saving ? "Saving…" : "Add transaction"}</Button>
                <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={() => changeFormOpen(false)}>Discard</Button>
              </div>
              {formError ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{formError}</p> : null}
            </form>
          </ActionSheet>
        </>}
      />

      <div className="overview-metrics mb-5">
        <StatCard label="Opening balance" value={opening} />
        <StatCard label="Inflow" value={inflow} tone="positive" />
        <StatCard label="Outflow" value={outflow} tone="negative" />
        <StatCard label="Closing balance" value={opening + inflow - outflow} />
      </div>

      <Panel
        title="Transactions"
        subtitle={
          <span className="flex gap-2 pt-2">
            {["all", "inflow", "outflow"].map((d) => (
              <button key={d} onClick={() => setDirFilter(d)} className={`rounded-full px-3 py-1 text-xs capitalize transition-colors ${dirFilter === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{d}</button>
            ))}
          </span>
        }
      >
        {txns.length > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search category, description, party…" />
            <span className="shrink-0 text-xs text-muted-foreground">{filtered.length} of {txns.length}</span>
          </div>
        )}
        {filtered.length === 0 ? (
          <EmptyState title={txns.length ? "No matching transactions" : "No transactions yet"} description={txns.length ? "Change the dates or search to see more transactions." : "Record a transaction or make a sale."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Direction</th><th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Party</th><th className="py-2 pr-4">Description</th><th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-4 text-muted-foreground">{t.date}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${t.direction === "inflow" ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"}`}>{t.direction}</span>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{t.category}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{t.party || "—"}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{t.description || "—"}</td>
                    <td className={`py-3 text-right font-medium ${t.direction === "inflow" ? "text-positive" : "text-negative"}`}>{money(t.amount)}</td>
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
