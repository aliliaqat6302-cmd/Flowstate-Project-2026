import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Save, PlusCircle, X, Building2, Wallet, Receipt, UserCircle } from "lucide-react";
import AccountSection from "@/components/customer/AccountSection";
import FinanceSection from "@/components/customer/FinanceSection";
import BillingTaxSection from "@/components/customer/BillingTaxSection";

const EMPTY = {
  companyName: "", primaryContactName: "", customerEmail: "", website: "", phone: "",
  idCardNo: "", industry: "", status: "active", owner: "", defaultCurrency: "PKR",
  defaultLanguage: "en", lifetimeValue: "", customerAddress: "",
  openingBalance: "", creditLimit: "", receivableAccount: "", paymentTerms: "",
  customerType: "", taxIncluded: false, allowCreditSales: false,
  billingAddress: "", shippingAddress: "", country: "", province: "", city: "",
  postalCode: "", ntnNumber: "", strnGstNumber: "", taxCategory: "", taxPercentage: "",
  unitId: "", unitName: "", categoryId: "", categoryName: "",
  portalAccess: false, loginEmail: "", username: "", sendWelcomeEmail: false,
};

export default function NewCustomer() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [units, setUnits] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    (async () => {
      const [u, c] = await Promise.all([
        api.entities.Unit.list("-created_date", 100),
        api.entities.Category.list("-created_date", 100),
      ]);
      setUnits(u); setCategories(c);
    })();
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    if (!form.companyName.trim()) { toast({ title: "Company Name is required", variant: "destructive" }); return false; }
    if (!form.primaryContactName.trim()) { toast({ title: "Primary Contact Name is required", variant: "destructive" }); return false; }
    if (!form.customerEmail.trim()) { toast({ title: "Customer Email is required", variant: "destructive" }); return false; }
    return true;
  };

  const payload = () => ({
    name: form.companyName,
    companyName: form.companyName,
    primaryContactName: form.primaryContactName,
    customerEmail: form.customerEmail,
    email: form.customerEmail,
    phone: form.phone,
    website: form.website,
    idCardNo: form.idCardNo,
    industry: form.industry,
    status: form.status,
    owner: form.owner,
    defaultCurrency: form.defaultCurrency,
    defaultLanguage: form.defaultLanguage,
    lifetimeValue: Number(form.lifetimeValue) || 0,
    customerAddress: form.customerAddress,
    address: form.customerAddress || form.billingAddress,
    unitId: form.unitId,
    unitName: form.unitName,
    categoryId: form.categoryId,
    categoryName: form.categoryName,
    openingBalance: Number(form.openingBalance) || 0,
    creditLimit: Number(form.creditLimit) || 0,
    receivableAccount: form.receivableAccount,
    paymentTerms: form.paymentTerms,
    customerType: form.customerType,
    taxIncluded: form.taxIncluded,
    allowCreditSales: form.allowCreditSales,
    billingAddress: form.billingAddress,
    shippingAddress: form.shippingAddress,
    country: form.country,
    province: form.province,
    city: form.city,
    postalCode: form.postalCode,
    ntnNumber: form.ntnNumber,
    strnGstNumber: form.strnGstNumber,
    taxCategory: form.taxCategory,
    taxPercentage: Number(form.taxPercentage) || 0,
    portalAccess: form.portalAccess,
    loginEmail: form.loginEmail,
    username: form.username,
    sendWelcomeEmail: form.sendWelcomeEmail,
  });

  const doSave = async (andNew) => {
    if (!validate()) return;
    setSaving(true);
    try {
      await api.entities.Customer.create(payload());
      toast({ title: "Customer saved", description: `${form.companyName} has been created successfully.` });
      if (andNew) {
        setForm({ ...EMPTY });
      } else {
        navigate("/customers");
      }
    } catch (err) {
      toast({ title: "Error saving customer", description: err.message, variant: "destructive" });
    }
    setSaving(false);
  };

  return (
    <div>
      <PageHeader
        title="New Customer"
        description="Account profile, billing, tax ownership, and contact access in one controlled record."
        action={
          <Button variant="outline" onClick={() => navigate("/customers")} className="rounded-full">
            <X className="h-4 w-4" /> Back
          </Button>
        }
      />

      <form onSubmit={(e) => { e.preventDefault(); doSave(false); }} className="space-y-6">
        <Panel
          title={<span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /> Profile + Owner</span>}
          subtitle="Customer identity, assignment, status and default settings."
        >
          <AccountSection form={form} set={set} units={units} categories={categories} />
        </Panel>

        <Panel
          title={<span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-muted-foreground" /> Opening Balance</span>}
          subtitle="Financial defaults and credit control."
        >
          <FinanceSection form={form} set={set} />
        </Panel>

        <Panel
          title={<span className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" /> Billing & Tax</span>}
          subtitle="Addresses and tax registration details."
        >
          <BillingTaxSection form={form} set={set} />
        </Panel>

        <Panel
          title={<span className="flex items-center gap-2"><UserCircle className="h-4 w-4 text-muted-foreground" /> Contact & Portal</span>}
          subtitle="Manage customer sign-in from the Customers list after saving this record."
        >
          <p className="text-sm text-muted-foreground">A customer verifies their email with a one-time sign-in code.</p>
        </Panel>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={saving} className="px-5">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Customer"}
          </Button>
          <Button type="button" onClick={() => doSave(true)} disabled={saving} variant="outline" className="rounded-full px-6">
            <PlusCircle className="h-4 w-4" /> Save & New
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate("/customers")} className="rounded-full px-6">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
