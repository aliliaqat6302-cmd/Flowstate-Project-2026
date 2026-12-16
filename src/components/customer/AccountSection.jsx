import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SearchableSelect from "@/components/ui-kit/SearchableSelect";


export default function AccountSection({ form, set, units = [], categories = [] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <Label htmlFor="customer-company" className="text-xs text-muted-foreground">Company Name *</Label>
        <Input id="customer-company" className="h-10 mt-1" value={form.companyName} onChange={(e) => set("companyName", e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="customer-primary-contact" className="text-xs text-muted-foreground">Primary Contact Name *</Label>
        <Input id="customer-primary-contact" className="h-10 mt-1" value={form.primaryContactName} onChange={(e) => set("primaryContactName", e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="customer-company-email" className="text-xs text-muted-foreground">Customer Email *</Label>
        <Input id="customer-company-email" type="email" className="h-10 mt-1" value={form.customerEmail} onChange={(e) => set("customerEmail", e.target.value)} required />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Unit</Label>
        <div className="mt-1">
          <SearchableSelect
            value={form.unitId}
            onChange={(val) => {
              const unit = units.find((u) => u.id === val);
              set("unitId", val);
              set("unitName", unit?.name || "");
            }}
            options={units.map((u) => ({ value: u.id, label: u.name }))}
            placeholder="Select unit"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Category</Label>
        <div className="mt-1">
          <SearchableSelect
            value={form.categoryId}
            onChange={(val) => {
              const cat = categories.find((c) => c.id === val);
              set("categoryId", val);
              set("categoryName", cat?.name || "");
            }}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Select category"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Website</Label>
        <Input className="h-10 mt-1" value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Phone Number</Label>
        <Input className="h-10 mt-1" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">ID Card / National ID</Label>
        <Input className="h-10 mt-1" value={form.idCardNo} onChange={(e) => set("idCardNo", e.target.value)} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Industry</Label>
        <Input className="h-10 mt-1" value={form.industry} onChange={(e) => set("industry", e.target.value)} placeholder="e.g. Retail" />
      </div>
      <div>
        <Label htmlFor="customer-status" className="text-xs text-muted-foreground">Status</Label>
        <GlassSelect id="customer-status" className="h-10 mt-1" value={form.status} onValueChange={(value) => set("status", value)}>
          <GlassSelectOption value="active">Active</GlassSelectOption>
          <GlassSelectOption value="inactive">Inactive</GlassSelectOption>
        </GlassSelect>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Owner</Label>
        <Input className="h-10 mt-1" value={form.owner} onChange={(e) => set("owner", e.target.value)} placeholder="Assigned to" />
      </div>
      <div>
        <Label htmlFor="customer-currency" className="text-xs text-muted-foreground">Default Currency</Label>
        <GlassSelect id="customer-currency" className="h-10 mt-1" value={form.defaultCurrency} onValueChange={(value) => set("defaultCurrency", value)}>
          <GlassSelectOption value="PKR">PKR — Pakistani Rupee</GlassSelectOption>
          <GlassSelectOption value="USD">USD — US Dollar</GlassSelectOption>
          <GlassSelectOption value="EUR">EUR — Euro</GlassSelectOption>
          <GlassSelectOption value="GBP">GBP — British Pound</GlassSelectOption>
          <GlassSelectOption value="AED">AED — UAE Dirham</GlassSelectOption>
        </GlassSelect>
      </div>
      <div>
        <Label htmlFor="customer-language" className="text-xs text-muted-foreground">Default Language</Label>
        <GlassSelect id="customer-language" className="h-10 mt-1" value={form.defaultLanguage} onValueChange={(value) => set("defaultLanguage", value)}>
          <GlassSelectOption value="en">English</GlassSelectOption>
          <GlassSelectOption value="ur">Urdu</GlassSelectOption>
          <GlassSelectOption value="ar">Arabic</GlassSelectOption>
        </GlassSelect>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Lifetime Value</Label>
        <Input type="number" step="any" className="h-10 mt-1" value={form.lifetimeValue} onChange={(e) => set("lifetimeValue", e.target.value)} placeholder="0.00" />
      </div>
      <div className="sm:col-span-2 lg:col-span-3">
        <Label className="text-xs text-muted-foreground">Customer Address</Label>
        <Input className="h-10 mt-1" value={form.customerAddress} onChange={(e) => set("customerAddress", e.target.value)} />
      </div>
    </div>
  );
}