import { useEffect, useState } from "react";
import { api } from "@/api/client";
import Panel from "@/components/ui-kit/Panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cashAfterChange, money, today } from "@/lib/format";

export default function RegisterPanel() {
  const [registers, setRegisters] = useState([]);
  const [openForm, setOpenForm] = useState({ cashierName: "", openingCash: "" });
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(null);
  const [closingCash, setClosingCash] = useState("");
  const [error, setError] = useState("");
  const load = async () => setRegisters(await api.entities.CashRegister.list("-created_date", 30));
  useEffect(() => { load().catch(() => setError("Could not load cash registers.")); }, []);

  const openRegister = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const cashierName = openForm.cashierName.trim();
      if (!cashierName) throw new Error("Enter a cashier name.");
      const opened = await api.entities.CashRegister.create({
        date: today(), cashierName, openingCash: Number(openForm.openingCash), status: "open",
      });
      setRegisters((previous) => [opened, ...previous]);
      setOpenForm({ cashierName: "", openingCash: "" });
    } catch (err) {
      setError(err.message || "Could not open the register.");
    } finally {
      setSaving(false);
    }
  };

  async function prepareClose(register) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const [orders, returns] = await Promise.all([
        api.entities.POSOrder.list("-created_date", 1000),
        api.entities.SaleReturn.list("-created_date", 1000),
      ]);
      const inSession = (row) => Date.parse(row.created_date) >= Date.parse(register.created_date);
      const totals = orders.filter(inSession).reduce((value, order) => ({
        cashSales: value.cashSales + cashAfterChange(order),
        cardSales: value.cardSales + (Number(order.cardAmount) || 0),
        mobileSales: value.mobileSales + (Number(order.mobileAmount) || 0),
      }), { cashSales: 0, cardSales: 0, mobileSales: 0 });
      const cashRefunds = returns.filter((refund) => inSession(refund) && refund.refundMethod === "cash")
        .reduce((total, refund) => total + (Number(refund.totalRefund) || 0), 0);
      const expectedCash = Math.round((Number(register.openingCash) + totals.cashSales - cashRefunds) * 100) / 100;
      setClosing({ id: register.id, name: register.cashierName, ...totals, cashRefunds, expectedCash });
      setClosingCash(String(Math.max(0, expectedCash)));
    } catch (err) {
      setError(err.message || "Could not calculate closing cash.");
    } finally {
      setSaving(false);
    }
  }

  async function closeRegister(event) {
    event.preventDefault();
    if (saving || !closing) return;
    setSaving(true);
    setError("");
    try {
      const { id, name: _cashierName, ...totals } = closing;
      const updated = await api.entities.CashRegister.update(id, { ...totals, status: "closed", closingCash: Number(closingCash) });
      setRegisters((previous) => previous.map((item) => item.id === id ? updated : item));
      setClosing(null);
    } catch (err) {
      setError(err.message || "Could not close the register.");
    } finally {
      setSaving(false);
    }
  }

  const current = registers.find((r) => r.status === "open");

  return (
    <div className="space-y-6">
      {error && !closing && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {current ? (
        <Panel title={`Open Register — ${current.cashierName}`} subtitle={`Opened ${current.date} · Opening cash ${money(current.openingCash)}`}>
          <Button onClick={() => prepareClose(current)} disabled={saving} className="rounded-full bg-primary px-6 hover:bg-primary/90">Close Register</Button>
        </Panel>
      ) : (
        <Panel title="Open Cash Register">
          <form onSubmit={openRegister} className="grid gap-4 sm:grid-cols-3">
            <div><Label htmlFor="register-cashier" className="text-xs text-muted-foreground">Cashier name</Label><Input id="register-cashier" className="h-10" value={openForm.cashierName} onChange={(e) => setOpenForm({ ...openForm, cashierName: e.target.value })} required /></div>
            <div><Label htmlFor="register-opening" className="text-xs text-muted-foreground">Opening cash</Label><Input id="register-opening" type="number" min="0" step="any" className="h-10" value={openForm.openingCash} onChange={(e) => setOpenForm({ ...openForm, openingCash: e.target.value })} required /></div>
            <div className="flex items-end"><Button type="submit" disabled={saving} className="rounded-full bg-primary px-6 hover:bg-primary/90">{saving ? "…" : "Open Register"}</Button></div>
          </form>
        </Panel>
      )}

      <Panel title="Recent Registers">
        {registers.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">No registers opened yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Cashier</th><th className="py-2 pr-4 text-right">Opening</th>
                  <th className="py-2 pr-4 text-right">Cash Sales</th><th className="py-2 pr-4 text-right">Expected</th><th className="py-2 pr-4 text-right">Closing</th><th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {registers.map((r) => (
                  <tr key={r.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4 text-muted-foreground">{r.date}</td>
                    <td className="py-3 pr-4 font-medium">{r.cashierName}</td>
                    <td className="py-3 pr-4 text-right">{money(r.openingCash)}</td>
                    <td className="py-3 pr-4 text-right">{money(r.cashSales)}</td>
                    <td className="py-3 pr-4 text-right">{money(r.expectedCash)}</td>
                    <td className="py-3 pr-4 text-right">{r.status === "closed" ? money(r.closingCash) : "—"}</td>
                    <td className="py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${r.status === "open" ? "bg-positive/10 text-positive" : "bg-muted text-muted-foreground"}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Dialog open={!!closing} onOpenChange={(open) => { if (!open && !saving) { setClosing(null); setError(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close register</DialogTitle>
            <DialogDescription>
              Expected cash for {closing?.name} is {money(closing?.expectedCash)}, including cash sales after change and cash refunds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={closeRegister} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="register-closing">Counted cash</Label>
              <Input id="register-closing" type="number" min="0" step="any" value={closingCash} onChange={(event) => setClosingCash(event.target.value)} required />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving}>Close register</Button>
              <Button type="button" variant="outline" disabled={saving} onClick={() => { setClosing(null); setError(""); }}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}