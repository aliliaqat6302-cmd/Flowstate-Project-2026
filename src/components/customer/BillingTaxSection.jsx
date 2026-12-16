import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function BillingTaxSection({ form, set }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="sm:col-span-2 lg:col-span-3">
        <Label className="text-xs text-muted-foreground">Billing Address</Label>
        <Input className="h-10 mt-1" value={form.billingAddress} onChange={(e) => set("billingAddress", e.target.value)} />
      </div>
      <div className="sm:col-span-2 lg:col-span-3">
        <Label className="text-xs text-muted-foreground">Shipping Address</Label>
        <Input className="h-10 mt-1" value={form.shippingAddress} onChange={(e) => set("shippingAddress", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Country</Label>
        <Input className="h-10 mt-1" value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="Pakistan" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Province / State</Label>
        <Input className="h-10 mt-1" value={form.province} onChange={(e) => set("province", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">City</Label>
        <Input className="h-10 mt-1" value={form.city} onChange={(e) => set("city", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Postal Code</Label>
        <Input className="h-10 mt-1" value={form.postalCode} onChange={(e) => set("postalCode", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">NTN Number</Label>
        <Input className="h-10 mt-1" value={form.ntnNumber} onChange={(e) => set("ntnNumber", e.target.value)} placeholder="National Tax Number" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">STRN / GST Number</Label>
        <Input className="h-10 mt-1" value={form.strnGstNumber} onChange={(e) => set("strnGstNumber", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Tax Category</Label>
        <Input className="h-10 mt-1" value={form.taxCategory} onChange={(e) => set("taxCategory", e.target.value)} placeholder="Standard / Zero-rated" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Tax Percentage</Label>
        <Input type="number" step="any" className="h-10 mt-1" value={form.taxPercentage} onChange={(e) => set("taxPercentage", e.target.value)} placeholder="0" />
      </div>
    </div>
  );
}