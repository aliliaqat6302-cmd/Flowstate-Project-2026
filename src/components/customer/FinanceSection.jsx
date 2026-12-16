import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";


export default function FinanceSection({ form, set }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <Label className="text-xs text-muted-foreground">Opening Balance</Label>
        <Input type="number" step="any" className="h-10 mt-1" value={form.openingBalance} onChange={(e) => set("openingBalance", e.target.value)} placeholder="0.00" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Credit Limit</Label>
        <Input type="number" step="any" className="h-10 mt-1" value={form.creditLimit} onChange={(e) => set("creditLimit", e.target.value)} placeholder="0.00" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Receivable Account</Label>
        <Input className="h-10 mt-1" value={form.receivableAccount} onChange={(e) => set("receivableAccount", e.target.value)} placeholder="GL Account" />
      </div>
      <div>
        <Label htmlFor="customer-payment-terms" className="text-xs text-muted-foreground">Payment Terms</Label>
        <GlassSelect id="customer-payment-terms" className="h-10 mt-1" value={form.paymentTerms} onValueChange={(value) => set("paymentTerms", value)}>
          <GlassSelectOption value="">Select terms</GlassSelectOption>
          <GlassSelectOption value="net15">Net 15</GlassSelectOption>
          <GlassSelectOption value="net30">Net 30</GlassSelectOption>
          <GlassSelectOption value="net45">Net 45</GlassSelectOption>
          <GlassSelectOption value="net60">Net 60</GlassSelectOption>
          <GlassSelectOption value="cod">Cash on Delivery</GlassSelectOption>
          <GlassSelectOption value="prepaid">Prepaid</GlassSelectOption>
        </GlassSelect>
      </div>
      <div>
        <Label htmlFor="customer-type" className="text-xs text-muted-foreground">Customer Type</Label>
        <GlassSelect id="customer-type" className="h-10 mt-1" value={form.customerType} onValueChange={(value) => set("customerType", value)}>
          <GlassSelectOption value="">Select type</GlassSelectOption>
          <GlassSelectOption value="individual">Individual</GlassSelectOption>
          <GlassSelectOption value="business">Business</GlassSelectOption>
          <GlassSelectOption value="wholesale">Wholesale</GlassSelectOption>
          <GlassSelectOption value="retail">Retail</GlassSelectOption>
        </GlassSelect>
      </div>
      <div className="flex items-center gap-3 pt-6">
        <Switch checked={form.taxIncluded} onCheckedChange={(v) => set("taxIncluded", v)} />
        <Label className="text-xs text-muted-foreground">Tax Included</Label>
      </div>
      <div className="flex items-center gap-3">
        <Switch checked={form.allowCreditSales} onCheckedChange={(v) => set("allowCreditSales", v)} />
        <Label className="text-xs text-muted-foreground">Allow Credit Sales</Label>
      </div>
    </div>
  );
}