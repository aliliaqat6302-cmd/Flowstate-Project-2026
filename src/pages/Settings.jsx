import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import ProfileSettings from "@/components/settings/ProfileSettings";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { Pencil, Trash2 } from "lucide-react";
import { today } from "@/lib/format";
import BranchSettings from "@/components/settings/BranchSettings";
import PrintingSettings from "@/components/settings/PrintingSettings";
import DeleteAccount from "@/components/settings/DeleteAccount";

export default function Settings() {
  const { hash } = useLocation();
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [fiscalYears, setFiscalYears] = useState([]);
  const [whForm, setWhForm] = useState({ name: "", address: "", manager: "", phone: "", email: "" });
  const [fyForm, setFyForm] = useState({ name: "", startDate: today(), endDate: "", status: "active" });
  const [units, setUnits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [unitForm, setUnitForm] = useState({ name: "", symbol: "", description: "" });
  const [catForm, setCatForm] = useState({ name: "", description: "" });

  const load = async () => {
    const [w, f, u, c] = await Promise.all([
      api.entities.Warehouse.list("-created_date", 50),
      api.entities.FiscalYear.list("-startDate", 50),
      api.entities.Unit.list("-created_date", 100),
      api.entities.Category.list("-created_date", 100),
    ]);
    setWarehouses(w); setFiscalYears(f); setUnits(u); setCategories(c);
  };
  useEffect(() => { load().catch(() => setFeedback({ error: true, text: "Could not load workspace settings." })); }, []);

  const resetWh = () => setWhForm({ name: "", address: "", manager: "", phone: "", email: "" });
  const resetFy = () => setFyForm({ name: "", startDate: today(), endDate: "", status: "active" });
  const resetUnit = () => setUnitForm({ name: "", symbol: "", description: "" });
  const resetCat = () => setCatForm({ name: "", description: "" });

  function discardEdit() {
    if (!editing) return;
    const reset = { Warehouse: resetWh, FiscalYear: resetFy, Unit: resetUnit, Category: resetCat };
    reset[editing.type]();
    setEditing(null);
  }

  async function saveRecord(event, type, form, reset) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const data = { ...form, name: form.name.trim() };
      if (!data.name) throw new Error("Enter a name.");
      if (type === "FiscalYear" && data.startDate > data.endDate) {
        throw new Error("The end date must be on or after the start date.");
      }
      if (editing?.type === type) {
        await api.entities[type].update(editing.id, data);
      } else {
        await api.entities[type].create(data);
      }
      reset();
      setEditing(null);
      await load();
      setFeedback({ text: data.name + " saved." });
    } catch (error) {
      setFeedback({ error: true, text: error.message || "Could not save this record." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(type, record, reset) {
    if (saving || !confirm("Delete " + record.name + "?")) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.entities[type].delete(record.id);
      if (editing?.id === record.id) {
        reset();
        setEditing(null);
      }
      await load();
    } catch (error) {
      setFeedback({ error: true, text: error.message || "Could not delete this record." });
    } finally {
      setSaving(false);
    }
  }

  function startEdit(type, record, form, setForm) {
    setEditing({ type, id: record.id });
    setFeedback(null);
    setForm(Object.fromEntries(Object.keys(form).map((key) => [key, record[key] ?? ""])));
    document.getElementById("setting-" + type)?.focus();
  }

  function recordActions(type, record, form, setForm, reset) {
    return (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" disabled={saving} aria-label={"Edit " + record.name} onClick={() => startEdit(type, record, form, setForm)}><Pencil aria-hidden="true" /></Button>
        <Button size="icon" variant="ghost" disabled={saving} aria-label={"Delete " + record.name} onClick={() => deleteRecord(type, record, reset)}><Trash2 aria-hidden="true" /></Button>
      </div>
    );
  }

  const f = "h-10";

  return (
    <div>
      <PageHeader title="Settings" description="Manage warehouses, fiscal years, units and categories." />
      {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "my-3 text-sm text-destructive" : "my-3 text-sm text-positive"}>{feedback.text}</p>}
      <Tabs key={hash} onValueChange={discardEdit} defaultValue={hash === "#account" ? "account" : "warehouses"}>
        <TabsList className="mb-6">
          <TabsTrigger value="warehouses">Warehouses</TabsTrigger>
          <TabsTrigger value="fiscal">Fiscal Year</TabsTrigger>
          <TabsTrigger value="units">Units</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="branch">Branch</TabsTrigger>
          <TabsTrigger value="printing">Printing</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>

        <TabsContent value="warehouses">
          <Panel title={editing?.type === "Warehouse" ? "Edit warehouse" : "Add warehouse"} className="mb-8">
            <form onSubmit={(event) => saveRecord(event, "Warehouse", whForm, resetWh)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><Label htmlFor="setting-Warehouse" className="text-xs text-muted-foreground">Name</Label><Input id="setting-Warehouse" className={f} value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} required /></div>
              <div><Label className="text-xs text-muted-foreground">Manager</Label><Input className={f} value={whForm.manager} onChange={(e) => setWhForm({ ...whForm, manager: e.target.value })} /></div>
              <div><Label className="text-xs text-muted-foreground">Phone</Label><Input className={f} value={whForm.phone} onChange={(e) => setWhForm({ ...whForm, phone: e.target.value })} /></div>
              <div><Label className="text-xs text-muted-foreground">Email</Label><Input className={f} value={whForm.email} onChange={(e) => setWhForm({ ...whForm, email: e.target.value })} /></div>
              <div className="lg:col-span-2"><Label className="text-xs text-muted-foreground">Address</Label><Input className={f} value={whForm.address} onChange={(e) => setWhForm({ ...whForm, address: e.target.value })} /></div>
              <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={saving} className="px-5">{editing?.type === "Warehouse" ? "Save changes" : "Add warehouse"}</Button>{editing?.type === "Warehouse" && <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={discardEdit}>Discard</Button>}</div>
            </form>
          </Panel>
          {warehouses.length === 0 ? (
            <EmptyState title="No warehouses" description="Add a warehouse to track storage locations." />
          ) : (
            <Panel title="Warehouses">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Manager</th><th className="py-2 pr-4">Contact</th><th className="py-2 pr-4">Address</th><th className="py-2"></th>
                  </tr></thead>
                  <tbody>
                    {warehouses.map((w) => (
                      <tr key={w.id} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-4 font-medium">{w.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{w.manager || "—"}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{[w.phone, w.email].filter(Boolean).join(" · ") || "—"}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{w.address || "—"}</td>
                        <td className="py-3">{recordActions("Warehouse", w, whForm, setWhForm, resetWh)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </TabsContent>

        <TabsContent value="fiscal">
          <Panel title={editing?.type === "FiscalYear" ? "Edit fiscal year" : "Add fiscal year"} className="mb-8">
            <form onSubmit={(event) => saveRecord(event, "FiscalYear", fyForm, resetFy)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><Label htmlFor="setting-FiscalYear" className="text-xs text-muted-foreground">Name</Label><Input id="setting-FiscalYear" className={f} value={fyForm.name} onChange={(e) => setFyForm({ ...fyForm, name: e.target.value })} required placeholder="FY 2026" /></div>
              <div><Label htmlFor="fiscal-start-date" className="text-xs text-muted-foreground">Start date</Label><DateInput id="fiscal-start-date" calendarLabel="Open fiscal year start calendar" className={f} value={fyForm.startDate} onValueChange={(date) => setFyForm({ ...fyForm, startDate: date })} required /></div>
              <div><Label htmlFor="fiscal-end-date" className="text-xs text-muted-foreground">End date</Label><DateInput id="fiscal-end-date" calendarLabel="Open fiscal year end calendar" className={f} value={fyForm.endDate} min={fyForm.startDate} onValueChange={(date) => setFyForm({ ...fyForm, endDate: date })} required /></div>
              <div>
                <Label htmlFor="fiscal-status" className="text-xs text-muted-foreground">Status</Label>
                <GlassSelect id="fiscal-status" className="h-10" value={fyForm.status} onValueChange={(value) => setFyForm({ ...fyForm, status: value })}>
                  <GlassSelectOption value="active">Active</GlassSelectOption><GlassSelectOption value="closed">Closed</GlassSelectOption>
                </GlassSelect>
              </div>
              <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" disabled={saving} className="px-5">{editing?.type === "FiscalYear" ? "Save changes" : "Add fiscal year"}</Button>{editing?.type === "FiscalYear" && <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={discardEdit}>Discard</Button>}</div>
            </form>
          </Panel>
          {fiscalYears.length === 0 ? (
            <EmptyState title="No fiscal years" description="Define your accounting periods here." />
          ) : (
            <Panel title="Fiscal Years">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Start</th><th className="py-2 pr-4">End</th><th className="py-2 pr-4">Status</th><th className="py-2"></th>
                  </tr></thead>
                  <tbody>
                    {fiscalYears.map((fy) => (
                      <tr key={fy.id} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-4 font-medium">{fy.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{fy.startDate}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{fy.endDate}</td>
                        <td className="py-3 pr-4"><span className={`rounded-full px-2 py-0.5 text-xs ${fy.status === "active" ? "bg-positive/10 text-positive" : "bg-muted text-muted-foreground"}`}>{fy.status}</span></td>
                        <td className="py-3">{recordActions("FiscalYear", fy, fyForm, setFyForm, resetFy)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </TabsContent>

        <TabsContent value="units">
          <Panel title={editing?.type === "Unit" ? "Edit unit" : "Add unit"} className="mb-8">
            <form onSubmit={(event) => saveRecord(event, "Unit", unitForm, resetUnit)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><Label htmlFor="setting-Unit" className="text-xs text-muted-foreground">Name *</Label><Input id="setting-Unit" className={f} value={unitForm.name} onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })} required placeholder="e.g. Pieces" /></div>
              <div><Label className="text-xs text-muted-foreground">Symbol</Label><Input className={f} value={unitForm.symbol} onChange={(e) => setUnitForm({ ...unitForm, symbol: e.target.value })} placeholder="e.g. pcs" /></div>
              <div><Label className="text-xs text-muted-foreground">Description</Label><Input className={f} value={unitForm.description} onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })} /></div>
              <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={saving} className="px-5">{editing?.type === "Unit" ? "Save changes" : "Add unit"}</Button>{editing?.type === "Unit" && <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={discardEdit}>Discard</Button>}</div>
            </form>
          </Panel>
          {units.length === 0 ? (
            <EmptyState title="No units" description="Add units of measure (e.g. Pieces, Kg, Box)." />
          ) : (
            <Panel title="Units">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Symbol</th><th className="py-2 pr-4">Description</th><th className="py-2"></th>
                  </tr></thead>
                  <tbody>
                    {units.map((u) => (
                      <tr key={u.id} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-4 font-medium">{u.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{u.symbol || "—"}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{u.description || "—"}</td>
                        <td className="py-3">{recordActions("Unit", u, unitForm, setUnitForm, resetUnit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </TabsContent>

        <TabsContent value="categories">
          <Panel title={editing?.type === "Category" ? "Edit category" : "Add category"} className="mb-8">
            <form onSubmit={(event) => saveRecord(event, "Category", catForm, resetCat)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><Label htmlFor="setting-Category" className="text-xs text-muted-foreground">Name *</Label><Input id="setting-Category" className={f} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required placeholder="e.g. Electronics" /></div>
              <div className="lg:col-span-2"><Label className="text-xs text-muted-foreground">Description</Label><Input className={f} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} /></div>
              <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={saving} className="px-5">{editing?.type === "Category" ? "Save changes" : "Add category"}</Button>{editing?.type === "Category" && <Button type="button" variant="outline" disabled={saving} className="ml-2" onClick={discardEdit}>Discard</Button>}</div>
            </form>
          </Panel>
          {categories.length === 0 ? (
            <EmptyState title="No categories" description="Add product or customer categories." />
          ) : (
            <Panel title="Categories">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Description</th><th className="py-2"></th>
                  </tr></thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-4 font-medium">{c.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{c.description || "—"}</td>
                        <td className="py-3">{recordActions("Category", c, catForm, setCatForm, resetCat)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </TabsContent>

        <TabsContent value="branch">
          <BranchSettings />
        </TabsContent>

        <TabsContent value="printing">
          <PrintingSettings />
        </TabsContent>

        <TabsContent value="account">
          <div className="space-y-5"><ProfileSettings /><DeleteAccount /></div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
