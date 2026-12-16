import { defineEntity } from "./entityStore.js";

// --- Line-item subdocuments (no own _id, they live inline on the parent) ---

const posLineItemSchema = {
  productId: String,
  productName: String,
  quantity: Number,
  unitPrice: Number,
  costPrice: Number,
  lineTotal: Number,
  refundUnitPrice: Number,
};

const returnItemSchema = {
  productId: String,
  productName: String,
  quantity: { type: Number, default: 0 },
  unitPrice: { type: Number, default: 0 },
  refundAmount: { type: Number, default: 0 },
};

// --- Entities ---

export const Branch = defineEntity("Branch", {
  businessName: { type: String, required: true },
  branchName: String,
  address: String,
  phone: String,
  email: String,
  logoUrl: String,
  isDefault: { type: Boolean, default: false },
});

export const CashRegister = defineEntity("CashRegister", {
  date: { type: String, required: true },
  cashierName: { type: String, required: true },
  openingCash: { type: Number, default: 0 },
  closingCash: { type: Number, default: 0 },
  expectedCash: { type: Number, default: 0 },
  cashSales: { type: Number, default: 0 },
  cashRefunds: { type: Number, default: 0 },
  cardSales: { type: Number, default: 0 },
  mobileSales: { type: Number, default: 0 },
  status: { type: String, enum: ["open", "closed"], default: "open" },
});

export const CashTransaction = defineEntity("CashTransaction", {
  date: { type: String, required: true },
  direction: { type: String, enum: ["inflow", "outflow"], default: "inflow", required: true },
  category: String,
  amount: { type: Number, default: 0, required: true },
  description: String,
  party: String,
  paymentMethod: { type: String, enum: ["cash", "bank", "card", "mobile", "other"], default: "cash" },
  relatedSaleId: String,
});

export const Category = defineEntity("Category", {
  name: { type: String, required: true },
  description: String,
});

export const Customer = defineEntity("Customer", {
  name: { type: String, required: true },
  phone: String,
  email: String,
  address: String,
  companyName: String,
  primaryContactName: String,
  customerEmail: String,
  website: String,
  idCardNo: String,
  industry: String,
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  owner: String, // free-text "account owner" field from the original schema
  defaultCurrency: { type: String, default: "PKR" },
  defaultLanguage: { type: String, default: "en" },
  lifetimeValue: { type: Number, default: 0 },
  customerAddress: String,
  unitId: String,
  unitName: String,
  categoryId: String,
  categoryName: String,
  openingBalance: { type: Number, default: 0 },
  creditLimit: { type: Number, default: 0 },
  receivableAccount: String,
  paymentTerms: String,
  customerType: String,
  taxIncluded: { type: Boolean, default: false },
  allowCreditSales: { type: Boolean, default: false },
  billingAddress: String,
  shippingAddress: String,
  country: String,
  province: String,
  city: String,
  postalCode: String,
  ntnNumber: String,
  strnGstNumber: String,
  taxCategory: String,
  taxPercentage: { type: Number, default: 0 },
  portalAccess: { type: Boolean, default: false },
  loginEmail: String,
  username: String,
  sendWelcomeEmail: { type: Boolean, default: false },
});

export const Expense = defineEntity("Expense", {
  date: { type: String, required: true },
  amount: { type: Number, default: 0, required: true },
  category: String,
  description: String,
  productId: String,
  productName: String,
});

export const FiscalYear = defineEntity("FiscalYear", {
  name: { type: String, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  status: { type: String, enum: ["active", "closed"], default: "active" },
});

export const InventoryMovement = defineEntity("InventoryMovement", {
  date: { type: String, required: true },
  productId: { type: String, required: true },
  productName: String,
  movementType: { type: String, enum: ["in", "out", "adjustment"], default: "in", required: true },
  quantity: { type: Number, default: 0, required: true },
  unitCost: { type: Number, default: 0 },
  balanceAfter: { type: Number, default: 0 },
  note: String,
});

export const POSOrder = defineEntity("POSOrder", {
  receiptNo: Number,
  date: { type: String, required: true },
  cashierName: String,
  customerName: String,
  lineItems: { type: [posLineItemSchema], default: [] },
  subtotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  totalCostOfSales: { type: Number, default: 0 },
  profit: { type: Number, default: 0 },
  cashAmount: { type: Number, default: 0 },
  cardAmount: { type: Number, default: 0 },
  mobileAmount: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  changeDue: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ["paid", "partial", "unpaid"], default: "paid" },
  amountPaid: Number,
});

export const PrintSetting = defineEntity("PrintSetting", {
  printerName: String,
  paperSize: { type: String, enum: ["58mm", "80mm", "A4"], default: "80mm" },
  copies: { type: Number, default: 1 },
  margins: { type: Number, default: 4 },
  autoPrint: { type: Boolean, default: false },
  showLogo: { type: Boolean, default: true },
  showCustomerInfo: { type: Boolean, default: true },
  showTax: { type: Boolean, default: true },
  showDiscount: { type: Boolean, default: true },
  showCashier: { type: Boolean, default: true },
  headerText: String,
  footerText: String,
  thankYouMessage: { type: String, default: "Thank you for your business!" },
});

export const Product = defineEntity("Product", {
  name: { type: String, required: true },
  sku: String,
  unit: { type: String, default: "pcs" },
  costPrice: { type: Number, default: 0 },
  sellingPrice: { type: Number, default: 0 },
  openingStock: { type: Number, default: 0 },
  currentStock: { type: Number, default: 0 },
  description: String,
});

export const Purchase = defineEntity("Purchase", {
  date: { type: String, required: true },
  productId: { type: String, required: true },
  productName: String,
  quantity: { type: Number, default: 0, required: true },
  unitCost: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  supplier: String,
  paymentMethod: { type: String, enum: ["cash", "bank", "card", "mobile", "other"], default: "cash" },
});

export const Sale = defineEntity("Sale", {
  date: { type: String, required: true },
  productId: { type: String, required: true },
  productName: String,
  customerName: String,
  quantity: { type: Number, default: 0, required: true },
  unitPrice: { type: Number, default: 0 },
  costPrice: { type: Number, default: 0 },
  costOfSales: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  sellingExpense: { type: Number, default: 0 },
  profit: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ["paid", "unpaid", "partial"], default: "paid" },
});

export const SaleReturn = defineEntity("SaleReturn", {
  date: { type: String, required: true },
  originalOrderId: String,
  originalReceiptNo: { type: Number, default: 0 },
  customerName: String,
  items: { type: [returnItemSchema], default: [] },
  totalRefund: { type: Number, default: 0 },
  reason: String,
  reasonNotes: String,
  refundMethod: { type: String, enum: ["cash", "bank", "card", "mobile", "credit"], default: "cash" },
});

export const Supplier = defineEntity("Supplier", {
  name: { type: String, required: true },
  email: String,
  phone: String,
  ntnNo: String,
  taxVat: String,
  balancePayable: { type: Number, default: 0 },
  address: String,
  status: { type: String, enum: ["active", "inactive"], default: "active" },
});

export const Unit = defineEntity("Unit", {
  name: { type: String, required: true },
  symbol: String,
  description: String,
});

export const Warehouse = defineEntity("Warehouse", {
  name: { type: String, required: true },
  address: String,
  manager: String,
  phone: String,
  email: String,
});

// Registry used by the generic CRUD router (routes/entities.routes.js) and
// anywhere else that needs to resolve an entity name -> Model dynamically.
export const ENTITIES = {
  Branch,
  CashRegister,
  CashTransaction,
  Category,
  Customer,
  Expense,
  FiscalYear,
  InventoryMovement,
  POSOrder,
  PrintSetting,
  Product,
  Purchase,
  Sale,
  SaleReturn,
  Supplier,
  Unit,
  Warehouse,
};
