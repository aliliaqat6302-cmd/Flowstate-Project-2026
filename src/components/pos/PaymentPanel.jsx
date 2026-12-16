import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { money } from "@/lib/format";

export default function PaymentPanel({ total, payment, setPayment, cashier, setCashier, change, totalPaid, onCheckout, saving }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Cashier</Label>
        <Input className="h-10" value={cashier} onChange={(e) => setCashier(e.target.value)} placeholder="Cashier name" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Discount</Label>
        <Input type="number" step="any" className="h-10" value={payment.discount} onChange={(e) => setPayment({ ...payment, discount: e.target.value })} placeholder="0.00" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div><Label className="text-xs text-muted-foreground">Cash</Label><Input type="number" step="any" className="h-10" value={payment.cash} onChange={(e) => setPayment({ ...payment, cash: e.target.value })} placeholder="0" /></div>
        <div><Label className="text-xs text-muted-foreground">Card</Label><Input type="number" step="any" className="h-10" value={payment.card} onChange={(e) => setPayment({ ...payment, card: e.target.value })} placeholder="0" /></div>
        <div><Label className="text-xs text-muted-foreground">Mobile</Label><Input type="number" step="any" className="h-10" value={payment.mobile} onChange={(e) => setPayment({ ...payment, mobile: e.target.value })} placeholder="0" /></div>
      </div>
      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Total due</span><span className="font-semibold text-foreground">{money(total)}</span></div>
      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Total paid</span><span className="font-medium">{money(totalPaid)}</span></div>
      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Change due</span><span className="font-medium text-positive">{money(change)}</span></div>
      <Button onClick={onCheckout} disabled={saving || total <= 0} className="w-full rounded-full bg-primary py-3 hover:bg-primary/90">
        {saving ? "Processing…" : "Complete Sale"}
      </Button>
    </div>
  );
}