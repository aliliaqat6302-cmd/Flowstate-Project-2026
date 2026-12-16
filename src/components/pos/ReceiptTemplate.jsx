import { money } from "@/lib/format";

const THERMAL_CONFIG = {
  "58mm": { width: "w-[56mm]", font: "text-[10px]", padding: "p-2", titleSize: "text-sm", logoSize: "h-12" },
  "80mm": { width: "w-[76mm]", font: "text-xs", padding: "p-3", titleSize: "text-base", logoSize: "h-16" },
};

const TYPE_LABELS = {
  receipt: "RECEIPT",
  invoice: "INVOICE",
  duplicate: "DUPLICATE COPY",
  "customer-copy": "CUSTOMER COPY",
};

export default function ReceiptTemplate({ order, branch, settings, paperSize = "80mm", type = "receipt" }) {
  if (!order) return null;
  const s = settings || {};
  const b = branch || {};
  const isA4 = paperSize === "A4";

  const showLogo = s.showLogo !== false && b.logoUrl;
  const showCustomer = s.showCustomerInfo !== false;
  const showTax = s.showTax !== false && Number(order.tax) > 0;
  const showDisc = s.showDiscount !== false && Number(order.discount) > 0;
  const showCashier = s.showCashier !== false;

  const typeLabel = TYPE_LABELS[type] || "RECEIPT";
  const dt = order.created_date ? new Date(order.created_date) : null;
  const dateTimeStr = dt ? dt.toLocaleString() : order.date;

  const payments = [];
  if (Number(order.cashAmount) > 0) payments.push({ label: "Cash", amount: order.cashAmount });
  if (Number(order.cardAmount) > 0) payments.push({ label: "Card", amount: order.cardAmount });
  if (Number(order.mobileAmount) > 0) payments.push({ label: "Mobile", amount: order.mobileAmount });

  if (isA4) {
    return (
      <div className="receipt-print w-[190mm] p-3 sm:p-8 mx-auto bg-white text-[#1a1a1a]">
        {s.headerText && <div className="text-center mb-4 text-sm">{s.headerText}</div>}
        <div className="flex justify-between items-start mb-8">
          <div>
            {showLogo && <img src={b.logoUrl} alt="logo" className="h-20 w-auto mb-3 object-contain" />}
            <div className="text-xl font-bold">{b.businessName || "POS Business"}</div>
            {b.branchName && <div className="text-sm">{b.branchName}</div>}
            {b.address && <div className="text-sm text-gray-500">{b.address}</div>}
            {b.phone && <div className="text-sm text-gray-500">Tel: {b.phone}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold tracking-tight">{typeLabel}</div>
            <div className="text-sm mt-1">#{order.receiptNo}</div>
            <div className="text-sm">{dateTimeStr}</div>
            {showCashier && <div className="text-sm">Cashier: {order.cashierName}</div>}
          </div>
        </div>

        {showCustomer && (
          <div className="mb-6 rounded-lg border border-gray-300 p-3">
            <div className="text-[11px] uppercase tracking-wider text-gray-500">Bill To</div>
            <div className="font-medium">{order.customerName}</div>
          </div>
        )}

        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b-2 border-gray-300 text-left text-xs uppercase tracking-wider text-gray-500">
              <th className="py-2 pr-4">Product</th>
              <th className="py-2 pr-4 text-right">Qty</th>
              <th className="py-2 pr-4 text-right">Unit Price</th>
              <th className="py-2 pr-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.lineItems?.map((item, i) => (
              <tr key={i} className="border-b border-gray-200">
                <td className="py-2 pr-4">{item.productName}</td>
                <td className="py-2 pr-4 text-right">{item.quantity}</td>
                <td className="py-2 pr-4 text-right">{money(item.unitPrice)}</td>
                <td className="py-2 pr-4 text-right font-medium">{money(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end mb-6">
          <div className="w-72 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{money(order.subtotal)}</span></div>
            {showDisc && <div className="flex justify-between"><span className="text-gray-500">Discount</span><span>-{money(order.discount)}</span></div>}
            {showTax && <div className="flex justify-between"><span className="text-gray-500">Tax</span><span>{money(order.tax)}</span></div>}
            <div className="flex justify-between text-base font-bold border-t border-gray-300 pt-2"><span>Total</span><span>{money(order.totalRevenue)}</span></div>
          </div>
        </div>

        <div className="border-t border-gray-300 pt-4">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">Payment Details</div>
          <div className="space-y-1 text-sm">
            {payments.map((p, i) => (
              <div key={i} className="flex justify-between"><span>{p.label}</span><span>{money(p.amount)}</span></div>
            ))}
            <div className="flex justify-between"><span>Total Paid</span><span>{money(order.totalPaid)}</span></div>
            <div className="flex justify-between"><span>Change Due</span><span>{money(order.changeDue)}</span></div>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <div>{s.thankYouMessage || "Thank you for your business!"}</div>
          {s.footerText && <div className="mt-1">{s.footerText}</div>}
        </div>
      </div>
    );
  }

  const cfg = THERMAL_CONFIG[paperSize] || THERMAL_CONFIG["80mm"];
  return (
    <div className={`receipt-print ${cfg.width} ${cfg.font} ${cfg.padding} mx-auto bg-white text-[#1a1a1a] font-mono`}>
      {s.headerText && <div className="text-center mb-2">{s.headerText}</div>}
      {showLogo && <div className="flex justify-center mb-2"><img src={b.logoUrl} alt="logo" className={`${cfg.logoSize} w-auto object-contain`} /></div>}
      <div className="text-center">
        <div className={`${cfg.titleSize} font-bold`}>{b.businessName || "POS Business"}</div>
        {b.branchName && <div className="mt-0.5">{b.branchName}</div>}
        {b.address && <div className="mt-0.5 text-gray-500">{b.address}</div>}
        {b.phone && <div className="mt-0.5 text-gray-500">Tel: {b.phone}</div>}
      </div>

      <div className={`my-2 text-center ${cfg.titleSize} font-bold border-t border-b border-dashed border-gray-400 py-1`}>
        {typeLabel}
      </div>

      <div className="space-y-0.5">
        <div className="flex justify-between"><span>Receipt #</span><span>{order.receiptNo}</span></div>
        <div className="flex justify-between"><span>Date</span><span>{dateTimeStr}</span></div>
        {showCashier && <div className="flex justify-between"><span>Cashier</span><span>{order.cashierName}</span></div>}
        {showCustomer && <div className="flex justify-between"><span>Customer</span><span>{order.customerName}</span></div>}
      </div>

      <div className="my-2 border-t border-dashed border-gray-400" />
      {order.lineItems?.map((item, i) => (
        <div key={i} className="mb-1">
          <div className="flex justify-between">
            <span className="flex-1 pr-2">{item.productName}</span>
            <span>{money(item.lineTotal)}</span>
          </div>
          <div className="text-gray-500">{item.quantity} × {money(item.unitPrice)}</div>
        </div>
      ))}

      <div className="my-2 border-t border-dashed border-gray-400" />
      <div className="space-y-0.5">
        <div className="flex justify-between"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
        {showDisc && <div className="flex justify-between"><span>Discount</span><span>-{money(order.discount)}</span></div>}
        {showTax && <div className="flex justify-between"><span>Tax</span><span>{money(order.tax)}</span></div>}
        <div className={`flex justify-between ${cfg.titleSize} font-bold border-t border-gray-400 pt-1`}><span>TOTAL</span><span>{money(order.totalRevenue)}</span></div>
      </div>

      <div className="my-2 border-t border-dashed border-gray-400" />
      <div className="space-y-0.5">
        {payments.map((p, i) => (
          <div key={i} className="flex justify-between"><span>{p.label}</span><span>{money(p.amount)}</span></div>
        ))}
        <div className="flex justify-between"><span>Paid</span><span>{money(order.totalPaid)}</span></div>
        <div className="flex justify-between"><span>Change</span><span>{money(order.changeDue)}</span></div>
      </div>

      <div className="my-2 border-t border-dashed border-gray-400" />
      <div className="text-center">
        <div>{s.thankYouMessage || "Thank you for your business!"}</div>
        {s.footerText && <div className="mt-1">{s.footerText}</div>}
      </div>
    </div>
  );
}