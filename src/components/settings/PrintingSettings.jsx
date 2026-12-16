import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Panel from "@/components/ui-kit/Panel";

export default function PrintingSettings() {
  const [setting, setSetting] = useState(null);
  const [form, setForm] = useState({
    printerName: "", paperSize: "80mm", copies: 1, margins: 4, autoPrint: false,
    showLogo: true, showCustomerInfo: true, showTax: true, showDiscount: true, showCashier: true,
    headerText: "", footerText: "", thankYouMessage: "Thank you for your business!",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    const settings = await api.entities.PrintSetting.list("-created_date", 10);
    if (settings[0]) {
      setSetting(settings[0]);
      setForm({
        printerName: settings[0].printerName || "",
        paperSize: settings[0].paperSize || "80mm",
        copies: settings[0].copies || 1,
        margins: settings[0].margins ?? 4,
        autoPrint: settings[0].autoPrint || false,
        showLogo: settings[0].showLogo !== false,
        showCustomerInfo: settings[0].showCustomerInfo !== false,
        showTax: settings[0].showTax !== false,
        showDiscount: settings[0].showDiscount !== false,
        showCashier: settings[0].showCashier !== false,
        headerText: settings[0].headerText || "",
        footerText: settings[0].footerText || "",
        thankYouMessage: settings[0].thankYouMessage || "Thank you for your business!",
      });
    }
  };
  useEffect(() => { load().catch(() => setMessage({ error: true, text: "Could not load printing settings." })); }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const saved = setting
        ? await api.entities.PrintSetting.update(setting.id, form)
        : await api.entities.PrintSetting.create(form);
      setSetting(saved);
      setMessage({ text: "Printing settings saved." });
    } catch (error) {
      setMessage({ error: true, text: error.message || "Could not save printing settings." });
    } finally {
      setSaving(false);
    }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const Toggle = ({ checked, onChange, label }) => (
    <div className="flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} />
      <Label className="text-sm">{label}</Label>
    </div>
  );

  return (
    <Panel title="Printing Settings" subtitle="Configure printer and receipt options">
      <form onSubmit={save} className="space-y-6">
        <div>
          <h3 className="text-sm font-semibold mb-3">Printer Configuration</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label className="text-xs text-muted-foreground">Printer Name</Label>
              <Input className="h-10 mt-1" value={form.printerName} onChange={(e) => set("printerName", e.target.value)} placeholder="Default" />
            </div>
            <div>
              <Label htmlFor="settings-paper-size" className="text-xs text-muted-foreground">Paper Size</Label>
              <GlassSelect id="settings-paper-size" className="h-10 mt-1" value={form.paperSize} onValueChange={(value) => set("paperSize", value)}>
                <GlassSelectOption value="58mm">58mm Thermal</GlassSelectOption>
                <GlassSelectOption value="80mm">80mm Thermal</GlassSelectOption>
                <GlassSelectOption value="A4">A4 Sheet</GlassSelectOption>
              </GlassSelect>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Copies</Label>
              <Input type="number" min="1" max="10" className="h-10 mt-1" value={form.copies} onChange={(e) => set("copies", Number(e.target.value))} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Margins (mm)</Label>
              <Input type="number" min="0" max="50" className="h-10 mt-1" value={form.margins} onChange={(e) => set("margins", Number(e.target.value))} />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">Receipt Options</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle checked={form.autoPrint} onChange={(v) => set("autoPrint", v)} label="Auto Print After Sale" />
            <Toggle checked={form.showLogo} onChange={(v) => set("showLogo", v)} label="Show Logo" />
            <Toggle checked={form.showCustomerInfo} onChange={(v) => set("showCustomerInfo", v)} label="Show Customer Info" />
            <Toggle checked={form.showTax} onChange={(v) => set("showTax", v)} label="Show Tax" />
            <Toggle checked={form.showDiscount} onChange={(v) => set("showDiscount", v)} label="Show Discount" />
            <Toggle checked={form.showCashier} onChange={(v) => set("showCashier", v)} label="Show Cashier" />
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">Messages</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-xs text-muted-foreground">Header Text</Label>
              <Input className="h-10 mt-1" value={form.headerText} onChange={(e) => set("headerText", e.target.value)} placeholder="e.g. Welcome to our store" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Footer Text</Label>
              <Input className="h-10 mt-1" value={form.footerText} onChange={(e) => set("footerText", e.target.value)} placeholder="e.g. Returns within 7 days" />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs text-muted-foreground">Thank You Message</Label>
              <Input className="h-10 mt-1" value={form.thankYouMessage} onChange={(e) => set("thankYouMessage", e.target.value)} />
            </div>
          </div>
        </div>

        <Button type="submit" disabled={saving} className="px-5">
          {saving ? "Saving…" : "Save printing settings"}
        </Button>
        {message && <p role={message.error ? "alert" : "status"} className="text-sm">{message.text}</p>}
      </form>
    </Panel>
  );
}
