import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Banknote, CreditCard, Smartphone, X } from "lucide-react";
import { money } from "@/lib/format";

const METHODS = [
  { key: "cash", label: "Cash", icon: Banknote },
  { key: "card", label: "Card", icon: CreditCard },
  { key: "mobile", label: "Mobile", icon: Smartphone },
];

export default function SplitPaymentDialog({ open, onClose, subtotal, total, discount, setDiscount, tax, setTax, cashier, setCashier, onCheckout, saving }) {
  const [method, setMethod] = useState("cash");
  const [amounts, setAmounts] = useState({ cash: "", card: "", mobile: "" });
  const [inputVal, setInputVal] = useState("");

  const numAmounts = {
    cash: Number(amounts.cash) || 0,
    card: Number(amounts.card) || 0,
    mobile: Number(amounts.mobile) || 0,
  };
  const totalPaid = numAmounts.cash + numAmounts.card + numAmounts.mobile;
  const remaining = Math.max(0, total - totalPaid);
  const change = Math.max(0, Math.round((totalPaid - total) * 100) / 100);
  const invalidChange = change > numAmounts.cash;

  const applyAmount = () => {
    const val = Number(inputVal) || 0;
    if (val <= 0) return;
    setAmounts((prev) => ({ ...prev, [method]: Math.round(((Number(prev[method]) || 0) + val) * 100) / 100 }));
    setInputVal("");
  };

  const quickFill = (val) => {
    setInputVal(String(val));
  };

  const removePayment = (key) => {
    setAmounts((prev) => ({ ...prev, [key]: "" }));
    setMethod(key);
    setInputVal("");
  };

  const handleClose = () => { if (!saving) onClose(); };

  const handleCheckout = () => {
    onCheckout({
      cashAmount: numAmounts.cash,
      cardAmount: numAmounts.card,
      mobileAmount: numAmounts.mobile,
    });
  };

  const activeMethod = METHODS.find((m) => m.key === method);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md p-0">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle>Take payment</DialogTitle>
          <DialogDescription>Enter cash, card or mobile amounts for this sale.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-5 pb-5">
          {/* Total Due */}
          <div className="rounded border bg-accent p-3 text-center text-accent-foreground">
            <div className="text-[11px] uppercase tracking-[0.15em] opacity-80">Total Due</div>
            <div className="flow-display-title tabular-nums">{money(total)}</div>
          </div>

          {/* Cashier + Discount */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Cashier</Label>
              <Input className="h-9" value={cashier} onChange={(e) => setCashier(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Discount</Label>
              <Input type="number" step="any" className="h-9" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Tax</Label>
              <Input type="number" step="any" className="h-9" value={tax} onChange={(e) => setTax(e.target.value)} placeholder="0.00" />
            </div>
          </div>

          {/* Method selector */}
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => (
              <button
                key={m.key}
                aria-pressed={method === m.key}
                onClick={() => { setMethod(m.key); setInputVal(""); }}
                className={`flex flex-col items-center gap-1 rounded border p-2 text-sm font-medium transition-all ${
                  method === m.key
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                <m.icon className="h-5 w-5" />
                {m.label}
                {numAmounts[m.key] > 0 && (
                  <span className="text-[10px] font-bold text-primary">{money(numAmounts[m.key])}</span>
                )}
              </button>
            ))}
          </div>

          {/* Amount input */}
          <div>
            <Label htmlFor="pos-payment-amount">Amount — {activeMethod?.label}</Label>
            <div className="mt-1 flex gap-2">
              <Input
                id="pos-payment-amount"
                type="number"
                min="0"
                step="any"
                className="h-12 text-lg font-semibold"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyAmount()}
                placeholder="0.00"
                autoFocus
              />
              <Button onClick={applyAmount} disabled={!(Number(inputVal) > 0) || saving} className="h-12 px-4">
                Add
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => quickFill(remaining)}>Exact {money(remaining)}</Button>
              <Button variant="outline" size="sm" onClick={() => quickFill(Math.ceil(remaining / 100) * 100)}>Round ↑</Button>
              <Button variant="outline" size="sm" onClick={() => setInputVal("")}>Clear</Button>
            </div>
          </div>

          {/* Applied payments */}
          {totalPaid > 0 && (
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Applied payments</div>
              {METHODS.map((m) => {
                const amt = numAmounts[m.key];
                if (!amt) return null;
                return (
                  <div key={m.key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><m.icon className="h-4 w-4 text-muted-foreground" /> {m.label}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{money(amt)}</span>
                      <button aria-label={"Remove " + m.label + " payment"} onClick={() => removePayment(m.key)} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Summary */}
          <div className="space-y-1.5 border-t border-border pt-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total paid</span><span className="font-medium">{money(totalPaid)}</span></div>
            {remaining > 0 && (
              <div className="flex justify-between font-medium text-negative"><span>Remaining</span><span>{money(remaining)}</span></div>
            )}
            {change > 0 && (
              <div className="flex justify-between font-medium text-positive"><span>Change due</span><span>{money(change)}</span></div>
            )}
          </div>

          {invalidChange && <p role="alert" className="text-sm text-destructive">Change due cannot exceed the cash received.</p>}

          {/* Actions */}
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose} className="flex-1">Cancel</Button>
            <Button
              onClick={handleCheckout}
              disabled={saving || invalidChange || (total > 0 && totalPaid <= 0)}
              className="flex-1"
            >
              {saving ? "Processing…" : remaining > 0 ? "Complete partial sale" : "Complete sale"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
