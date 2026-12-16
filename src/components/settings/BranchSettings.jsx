import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Panel from "@/components/ui-kit/Panel";
import { Upload } from "lucide-react";

export default function BranchSettings() {
  const [branch, setBranch] = useState(null);
  const [form, setForm] = useState({ businessName: "", branchName: "", address: "", phone: "", email: "", logoUrl: "", isDefault: true });
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const [message, setMessage] = useState(null);

  const load = async () => {
    const branches = await api.entities.Branch.list("-created_date", 10);
    const def = branches.find((b) => b.isDefault) || branches[0];
    if (def) {
      setBranch(def);
      setForm({
        businessName: def.businessName || "",
        branchName: def.branchName || "",
        address: def.address || "",
        phone: def.phone || "",
        email: def.email || "",
        logoUrl: def.logoUrl || "",
        isDefault: def.isDefault !== false,
      });
    }
  };
  useEffect(() => { load().catch(() => setMessage({ error: true, text: "Could not load branch information." })); }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const details = { ...form, businessName: form.businessName.trim() };
      if (!details.businessName) throw new Error("Enter a business name.");
      const saved = branch
        ? await api.entities.Branch.update(branch.id, details)
        : await api.entities.Branch.create(details);
      setBranch(saved);
      setForm(details);
      queryClient.invalidateQueries({ queryKey: ["workspace-branches"] });
      setMessage({ text: "Branch saved." });
    } catch (error) {
      setMessage({ error: true, text: error.message || "Could not save the branch." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      setForm((f) => ({ ...f, logoUrl: file_url }));
    } catch (error) {
      setMessage({ error: true, text: error.message || "Could not upload the logo." });
    }
  };

  return (
    <Panel title="Business / Branch Information" subtitle="Appears on receipts and invoices">
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Label htmlFor="branch-business-name" className="text-xs text-muted-foreground">Business Name *</Label>
          <Input id="branch-business-name" className="h-10 mt-1" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} required />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Branch Name</Label>
          <Input className="h-10 mt-1" value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Phone</Label>
          <Input className="h-10 mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Email</Label>
          <Input className="h-10 mt-1" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="lg:col-span-2">
          <Label className="text-xs text-muted-foreground">Address</Label>
          <Input className="h-10 mt-1" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Label className="text-xs text-muted-foreground">Logo</Label>
          <div className="mt-1 flex items-center gap-3">
            {form.logoUrl && <img src={form.logoUrl} alt="logo" className="h-16 w-16 rounded-lg border border-border object-contain" />}
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-input bg-transparent px-4 text-sm shadow-sm hover:bg-accent">
              <Upload className="h-4 w-4" /> Upload Logo
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </label>
            {form.logoUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ ...form, logoUrl: "" })}>Remove</Button>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={form.isDefault} onCheckedChange={(v) => setForm({ ...form, isDefault: v })} />
          <Label className="text-sm">Set as default branch</Label>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Button type="submit" disabled={saving} className="px-5">
            {saving ? "Saving…" : "Save branch info"}
          </Button>
        </div>
        {message && <p role={message.error ? "alert" : "status"} className="text-sm sm:col-span-2 lg:col-span-3">{message.text}</p>}
      </form>
    </Panel>
  );
}
