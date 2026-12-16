import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/api/client";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import StatCard from "@/components/ui-kit/StatCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProductSearch from "@/components/pos/ProductSearch";
import CartPanel from "@/components/pos/CartPanel";
import HeldOrdersDialog from "@/components/pos/HeldOrdersDialog";
import SplitPaymentDialog from "@/components/pos/SplitPaymentDialog";
import ReceiptView from "@/components/pos/ReceiptView";
import RegisterPanel from "@/components/pos/RegisterPanel";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";
import { printWithSize } from "@/lib/print";
import { loadHeldOrders, saveHeldOrder, removeHeldOrder } from "@/lib/heldOrders";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { cashAfterChange, money, today } from "@/lib/format";

export default function POS() {
  const { user } = useAuth();
  const ownerId = user.id;
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [walkInName, setWalkInName] = useState("");
  const [discount, setDiscount] = useState("");
  const [shipping, setShipping] = useState("");
  const [cashier, setCashier] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState([]);
  const [tax, setTax] = useState("");
  const [branch, setBranch] = useState(null);
  const [settings, setSettings] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewType, setPreviewType] = useState("receipt");
  const [previewPaperSize, setPreviewPaperSize] = useState("80mm");
  const [heldOrders, setHeldOrders] = useState([]);
  const [showHeld, setShowHeld] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const loadProducts = async () =>
    setProducts(await api.entities.Product.list("-created_date", 200));
  const loadCustomers = async () =>
    setCustomers(await api.entities.Customer.list("-created_date", 200));
  const loadOrders = async () =>
    setOrders(await api.entities.POSOrder.list("-date", 100));
  const loadPrintContext = async () => {
    const [branches, printSettings] = await Promise.all([
      api.entities.Branch.list("-created_date", 10),
      api.entities.PrintSetting.list("-created_date", 10),
    ]);
    setBranch(branches.find((b) => b.isDefault) || branches[0] || null);
    setSettings(printSettings[0] || null);
  };

  useEffect(() => {
    loadProducts();
    loadCustomers();
    loadOrders();
    loadPrintContext();
    setHeldOrders(loadHeldOrders(ownerId));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resumeId = params.get("resume");
    if (resumeId) {
      const allHeld = loadHeldOrders(ownerId);
      const order = allHeld.find((o) => String(o.id) === String(resumeId));
      if (order) {
        setCart(order.cart || []);
        setCustomer(order.customer || null);
        setWalkInName(order.walkInName || "");
        setDiscount(order.discount || "");
        setShipping(order.shipping || "");
        setTax(order.tax || "");
        removeHeldOrder(ownerId, order.id);
        setHeldOrders(loadHeldOrders(ownerId));
        toast({
          title: "Order resumed",
          description: "Cart restored from held invoices.",
        });
      }
      window.history.replaceState({}, "", "/pos");
    }
  }, []);

  const getStock = (productId) => {
    const p = products.find((p) => p.id === productId);
    return Number(p?.currentStock) || 0;
  };

  const addToCart = (product) => {
    const stock = Number(product.currentStock) || 0;
    const existing = cart.find((i) => i.productId === product.id);
    const nextQty = (existing?.quantity || 0) + 1;
    if (nextQty > stock) {
      toast({
        title: "Stock limit reached",
        description: `Only ${stock} in stock`,
        variant: "destructive",
      });
      return;
    }
    setCart((prev) => {
      const ex = prev.find((i) => i.productId === product.id);
      if (ex)
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          quantity: 1,
          discountPct: 0,
          unitPrice: Number(product.sellingPrice) || Number(product.costPrice) || 0,
          costPrice: Number(product.costPrice) || 0,
        },
      ];
    });
  };

  const updateQty = (productId, qty) => {
    let newQty = qty;
    const stock = getStock(productId);
    if (newQty > stock) {
      toast({
        title: "Stock limit reached",
        description: `Only ${stock} in stock`,
        variant: "destructive",
      });
      newQty = stock;
    }
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: Math.max(0, newQty) } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const updateDiscountPct = (productId, pct) => {
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, discountPct: Math.max(0, Math.min(100, Number(pct) || 0)) }
          : i
      )
    );
  };

  const removeFromCart = (productId) =>
    setCart((prev) => prev.filter((i) => i.productId !== productId));

  const lineTotal = (i) =>
    i.quantity * i.unitPrice * (1 - (Number(i.discountPct) || 0) / 100);
  const subtotal = cart.reduce((a, i) => a + lineTotal(i), 0);
  const disc = Number(discount) || 0;
  const taxAmt = Number(tax) || 0;
  const ship = Number(shipping) || 0;
  const total = Math.max(0, Math.round((subtotal - disc + taxAmt + ship) * 100) / 100);

  const resetCart = () => {
    setCart([]);
    setCustomer(null);
    setWalkInName("");
    setDiscount("");
    setShipping("");
    setTax("");
  };

  const checkout = async (paymentAmounts) => {
    if (cart.length === 0) return;
    setSaving(true);
    try {
      const customerName = customer ? customer.name : walkInName || "Walk-in";
      const res = await api.functions.invoke("recordPOSOrder", {
        items: cart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.unitPrice * (1 - (Number(i.discountPct) || 0) / 100),
        })),
        date: today(),
        cashierName: cashier || "Cashier",
        customerName,
        discount: disc,
        tax: taxAmt + ship,
        cashAmount: paymentAmounts.cashAmount,
        cardAmount: paymentAmounts.cardAmount,
        mobileAmount: paymentAmounts.mobileAmount,
      });
      setShowPayment(false);
      setLastOrder(res.data.order);
      toast({
        title: "Sale completed",
        description: `${money(res.data.order.totalRevenue)} charged — Receipt #${res.data.order.receiptNo}`,
      });
      resetCart();
      loadProducts();
      loadOrders();
      if (settings?.autoPrint) {
        setTimeout(() => printWithSize(settings.paperSize || "80mm"), 500);
      }
    } catch (e) {
      toast({
        title: "Sale failed",
        description: e.message || "Could not complete the sale. Please try again.",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  const handleHold = () => {
    if (cart.length === 0) {
      toast({ title: "Cannot hold an empty cart", variant: "destructive" });
      return;
    }
    saveHeldOrder(ownerId, { cart, customer, walkInName, discount, shipping, tax });
    setHeldOrders(loadHeldOrders(ownerId));
    resetCart();
    toast({
      title: "Order held",
      description: "Resume it later from Held Invoices.",
    });
  };

  const handleResume = (order) => {
    setCart(order.cart || []);
    setCustomer(order.customer || null);
    setWalkInName(order.walkInName || "");
    setDiscount(order.discount || "");
    setShipping(order.shipping || "");
    setTax(order.tax || "");
    removeHeldOrder(ownerId, order.id);
    setHeldOrders(loadHeldOrders(ownerId));
    setShowHeld(false);
    toast({
      title: "Order resumed",
      description: "Cart restored — ready to complete.",
    });
  };

  const handleDeleteHeld = (id) => {
    if (!confirm("Discard this held invoice? This cannot be undone.")) return;
    removeHeldOrder(ownerId, id);
    setHeldOrders(loadHeldOrders(ownerId));
  };

  const handleClear = () => {
    if (cart.length === 0) return;
    if (!confirm("Clear all items from the cart?")) return;
    resetCart();
  };

  const todayStr = today();
  const todayOrders = orders.filter((o) => o.date === todayStr);
  const todayRevenue = todayOrders.reduce(
    (a, o) => a + (Number(o.totalRevenue) || 0),
    0
  );
  const todayCost = todayOrders.reduce(
    (a, o) => a + (Number(o.totalCostOfSales) || 0),
    0
  );
  const todayProfit = todayOrders.reduce(
    (a, o) => a + (Number(o.profit) || 0),
    0
  );
  const todayCash = todayOrders.reduce(
    (a, o) => a + cashAfterChange(o),
    0
  );
  const todayCard = todayOrders.reduce(
    (a, o) => a + (Number(o.cardAmount) || 0),
    0
  );
  const todayMobile = todayOrders.reduce(
    (a, o) => a + (Number(o.mobileAmount) || 0),
    0
  );

  const handlePrintSelect = (key) => {
    const defaultPaper = settings?.paperSize || "80mm";
    switch (key) {
      case "receipt":
        setPreviewType("receipt");
        setPreviewPaperSize(defaultPaper);
        setShowPreview(true);
        break;
      case "thermal":
        setPreviewType("receipt");
        setPreviewPaperSize("80mm");
        setShowPreview(true);
        break;
      case "invoice":
        setPreviewType("invoice");
        setPreviewPaperSize("A4");
        setShowPreview(true);
        break;
      case "a4":
        setPreviewType("invoice");
        setPreviewPaperSize("A4");
        setShowPreview(true);
        break;
      case "customer-copy":
        setPreviewType("customer-copy");
        setPreviewPaperSize("80mm");
        setShowPreview(true);
        break;
      case "duplicate":
        setPreviewType("duplicate");
        setPreviewPaperSize("80mm");
        setShowPreview(true);
        break;
      case "reprint-last":
        if (lastOrder) {
          setPreviewType("receipt");
          setPreviewPaperSize(defaultPaper);
          setShowPreview(true);
        }
        break;
      case "reprint-previous":
        navigate("/reprint-receipt");
        break;
    }
  };

  return (
    <div>
      <PageHeader
        title="Point of sale"
        description="Fast checkout with split payments and receipt printing."
      />
      <Tabs defaultValue="checkout">
        <TabsList className="mb-3">
          <TabsTrigger value="checkout">Checkout</TabsTrigger>
          <TabsTrigger value="register">Cash register</TabsTrigger>
          <TabsTrigger value="report">Trading report</TabsTrigger>
        </TabsList>

        <TabsContent value="checkout">
          <div className="pos-workbench">
            <div>
              <ProductSearch products={products} onAdd={addToCart} />
            </div>
            <div className="pos-order">
              <CartPanel
                items={cart}
                customers={customers}
                customer={customer}
                setCustomer={setCustomer}
                walkInName={walkInName}
                setWalkInName={setWalkInName}
                discount={discount}
                setDiscount={setDiscount}
                shipping={shipping}
                setShipping={setShipping}
                tax={tax}
                setTax={setTax}
                subtotal={subtotal}
                total={total}
                onQtyChange={updateQty}
                onDiscountChange={updateDiscountPct}
                onRemove={removeFromCart}
                onHold={handleHold}
                onShowHeld={() => setShowHeld(true)}
                heldCount={heldOrders.length}
                onCheckout={() => setShowPayment(true)}
                onClear={handleClear}
                saving={saving}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="register">
          <RegisterPanel />
        </TabsContent>

        <TabsContent value="report">
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Today's revenue" value={todayRevenue} />
            <StatCard label="Today's cost" value={todayCost} />
            <StatCard
              label="Today's profit"
              value={todayProfit}
              tone={todayProfit >= 0 ? "positive" : "negative"}
            />
            <StatCard label="Orders" value={todayOrders.length} isMoney={false} />
          </div>
          <Panel
            title="Today's Trading Report"
            subtitle="Cash, card, mobile breakdown"
          >
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-positive/10 p-4">
                <div className="text-xs text-muted-foreground">Cash</div>
                <div className="text-lg font-semibold text-positive">
                  {money(todayCash)}
                </div>
              </div>
              <div className="rounded-xl bg-secondary p-4">
                <div className="text-xs text-muted-foreground">Card</div>
                <div className="text-lg font-semibold text-secondary-foreground">
                  {money(todayCard)}
                </div>
              </div>
              <div className="rounded-xl bg-secondary p-4">
                <div className="text-xs text-muted-foreground">Mobile</div>
                <div className="text-lg font-semibold text-secondary-foreground">
                  {money(todayMobile)}
                </div>
              </div>
            </div>
            {todayOrders.length === 0 ? (
              <EmptyState
                title="No orders today"
                description="POS sales will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                      <th className="py-2 pr-4">Receipt</th>
                      <th className="py-2 pr-4">Cashier</th>
                      <th className="py-2 pr-4 text-right">Revenue</th>
                      <th className="py-2 pr-4 text-right">Cost</th>
                      <th className="py-2 pr-4 text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayOrders.map((o) => (
                      <tr
                        key={o.id}
                        className="border-b border-border/50 last:border-0 transition-colors hover:bg-muted/40"
                      >
                        <td className="py-3 pr-4 tabular-nums text-xs">
                          {o.receiptNo}
                        </td>
                        <td className="py-3 pr-4">{o.cashierName}</td>
                        <td className="py-3 pr-4 text-right">
                          {money(o.totalRevenue)}
                        </td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">
                          {money(o.totalCostOfSales)}
                        </td>
                        <td
                          className={`py-3 pr-4 text-right ${o.profit >= 0 ? "text-positive" : "text-negative"}`}
                        >
                          {money(o.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <HeldOrdersDialog
        open={showHeld}
        onClose={() => setShowHeld(false)}
        orders={heldOrders}
        onResume={handleResume}
        onDelete={handleDeleteHeld}
      />

      {showPayment ? <SplitPaymentDialog
        open={showPayment}
        onClose={() => setShowPayment(false)}
        subtotal={subtotal}
        total={total}
        discount={discount}
        setDiscount={setDiscount}
        tax={tax}
        setTax={setTax}
        cashier={cashier}
        setCashier={setCashier}
        onCheckout={checkout}
        saving={saving}
      /> : null}

      {lastOrder && (
        <ReceiptView
          order={lastOrder}
          branch={branch}
          settings={settings}
          onClose={() => setLastOrder(null)}
          onPrintSelect={handlePrintSelect}
        />
      )}

      <PrintPreviewDialog
        open={showPreview}
        onClose={() => setShowPreview(false)}
        order={lastOrder}
        branch={branch}
        settings={settings}
        initialPaperSize={previewPaperSize}
        type={previewType}
      />
    </div>
  );
}
