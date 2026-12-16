import { Router } from "express";
import { withTransaction } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import {
  Product,
  Sale,
  POSOrder,
  Purchase,
  Expense,
  SaleReturn,
  CashTransaction,
  Customer,
  Supplier,
} from "../models/entities.js";
import { num, today, addCash, moveStock } from "../utils/finance.js";

const router = Router();
router.use(requireAuth);

function getOwnedProduct(id, ownerUserId, client) {
  return Product.get(ownerUserId, id, client, { forUpdate: true });
}

function invalid(message, status = 400) {
  return { status, body: { error: message } };
}

function amount(value) {
  return value === undefined || value === null || value === "" ? 0 : Number(value);
}

function validAmount(value) {
  return Number.isFinite(value) && value >= 0;
}

function moneyRound(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function transactional(handler) {
  return async (req, res, next) => {
    try {
      const { status = 200, body } = await withTransaction(async (client) => {
        // Serialize financial writes for one owner so multi-product orders acquire
        // stock locks without competing with another order for the same owner.
        await client.query("SELECT pg_advisory_xact_lock(1285670913, hashtext($1))", [req.user.id]);
        return handler(req, client);
      });
      res.status(status).json(body);
    } catch (err) {
      next(err);
    }
  };
}

// POST /api/functions/recordSale
router.post("/recordSale", transactional(async (req, client) => {
  const ownerUserId = req.user.id;
  const { productId, customerName, quantity, unitPrice, sellingExpense, paymentStatus = "paid", amountPaid, date, paymentMethod } =
    req.body || {};

  const qty = amount(quantity);
  const price = amount(unitPrice);
  const expense = amount(sellingExpense);
  if (!productId || !validAmount(qty) || qty === 0 || !validAmount(price) || !validAmount(expense)) {
    return invalid("Enter a positive quantity and valid sale amounts");
  }
  const product = await getOwnedProduct(productId, ownerUserId, client);
  if (!product) return invalid("Product not found", 404);
  if (qty > num(product.currentStock)) return invalid("Sale quantity exceeds available stock", 409);

  const costPrice = num(product.costPrice);
  const costOfSales = moneyRound(qty * costPrice);
  const totalRevenue = moneyRound(qty * price);
  const received = paymentStatus === "unpaid" ? 0 : paymentStatus === "partial" ? amount(amountPaid) : totalRevenue;
  if (paymentStatus === "partial" && (!validAmount(received) || received <= 0 || received >= totalRevenue)) {
    return invalid("Enter the amount received, between zero and the full sale total");
  }
  const profit = totalRevenue - costOfSales - expense;
  const saleDate = date || today();

  const sale = await Sale.create({
    ownerUserId,
    date: saleDate,
    productId,
    productName: product.name,
    customerName: customerName || "",
    quantity: qty,
    unitPrice: price,
    costPrice,
    costOfSales,
    totalRevenue,
    sellingExpense: expense,
    profit,
    paymentStatus,
    amountPaid: received,
  }, client);

  if (received > 0) {
    await addCash(ownerUserId, {
      date: saleDate,
      direction: "inflow",
      category: "sales",
      amount: received,
      description: `Sale of ${qty} ${product.unit || "pcs"} ${product.name}`,
      party: customerName || "Walk-in",
      paymentMethod,
      relatedSaleId: sale.id,
    }, client);
  }

  await moveStock(ownerUserId, product, {
    date: saleDate,
    movementType: "out",
    quantity: qty,
    unitCost: costPrice,
    note: `Sold to ${customerName || "Walk-in"}`,
  }, client);

  if (expense > 0) {
    await Expense.create({
      ownerUserId,
      date: saleDate,
      amount: expense,
      category: "selling",
      description: `Selling expense for ${product.name}`,
      productId,
      productName: product.name,
    }, client);
    await addCash(ownerUserId, {
      date: saleDate,
      direction: "outflow",
      category: "selling",
      amount: expense,
      description: `Selling expense for ${product.name}`,
      party: customerName || "Walk-in",
      paymentMethod,
      relatedSaleId: sale.id,
    }, client);
  }

  return { body: { sale } };
}));

// POST /api/functions/recordPOSOrder
router.post("/recordPOSOrder", transactional(async (req, client) => {
  const ownerUserId = req.user.id;
  const { items, cashierName, customerName, date, discount, tax, cashAmount, cardAmount, mobileAmount } =
    req.body || {};

  if (!Array.isArray(items) || items.length === 0) return invalid("No items in order");

  const disc = amount(discount);
  const taxAmount = amount(tax);
  const cash = amount(cashAmount);
  const card = amount(cardAmount);
  const mobile = amount(mobileAmount);
  if (![disc, taxAmount, cash, card, mobile].every(validAmount)) {
    return invalid("Discount, tax and payments must be non-negative amounts");
  }

  const orderDate = date || today();
  const seen = new Set();
  const lines = [];
  for (const item of items) {
    const productId = item?.productId;
    const quantity = amount(item?.quantity);
    const unitPrice = amount(item?.unitPrice);
    if (!productId || seen.has(productId) || !validAmount(quantity) || quantity === 0 || !validAmount(unitPrice)) {
      return invalid("Enter one valid quantity and price per product");
    }
    seen.add(productId);
    const product = await getOwnedProduct(productId, ownerUserId, client);
    if (!product) return invalid("Product not found", 404);
    if (quantity > num(product.currentStock)) return invalid("Not enough stock for " + product.name, 409);
    const costPrice = num(product.costPrice);
    lines.push({ product, quantity, unitPrice, costPrice, lineTotal: moneyRound(quantity * unitPrice) });
  }

  const totalRevenue = moneyRound(lines.reduce((total, line) => total + line.lineTotal, 0));
  const totalCostOfSales = moneyRound(lines.reduce((total, line) => total + moneyRound(line.quantity * line.costPrice), 0));
  const finalRevenue = moneyRound(totalRevenue - disc + taxAmount);
  const totalPaid = moneyRound(cash + card + mobile);
  const changeDue = moneyRound(Math.max(0, totalPaid - finalRevenue));
  if (finalRevenue < 0) return invalid("Discount cannot exceed the sale total");
  if (finalRevenue > 0 && totalPaid === 0) return invalid("Enter at least one payment amount");
  if (changeDue > cash) return invalid("Change due cannot exceed the cash received");

  const netCash = moneyRound(cash - changeDue);
  const profit = moneyRound(finalRevenue - totalCostOfSales);
  const receiptNo = Date.now();
  const paymentStatus = totalPaid >= finalRevenue ? "paid" : "partial";
  const lineItems = [];
  let bookedRevenue = 0;
  let allocatedBasis = 0;
  for (const [index, line] of lines.entries()) {
    const { product, quantity, unitPrice, costPrice, lineTotal } = line;
    allocatedBasis += lineTotal;
    const cumulativeShare = totalRevenue > 0 ? allocatedBasis / totalRevenue : (index + 1) / lines.length;
    const nextRevenue = index === lines.length - 1 ? finalRevenue : moneyRound(finalRevenue * cumulativeShare);
    const allocatedRevenue = moneyRound(nextRevenue - bookedRevenue);
    bookedRevenue = nextRevenue;
    const costOfSales = moneyRound(quantity * costPrice);
    lineItems.push({ productId: product.id, productName: product.name, quantity, unitPrice, costPrice, lineTotal, refundUnitPrice: allocatedRevenue / quantity });

    await Sale.create({
      ownerUserId, date: orderDate, productId: product.id, productName: product.name,
      customerName: customerName || "Walk-in", quantity, unitPrice, costPrice, costOfSales,
      totalRevenue: allocatedRevenue, sellingExpense: 0, profit: moneyRound(allocatedRevenue - costOfSales), paymentStatus,
    }, client);

    await moveStock(ownerUserId, product, {
      date: orderDate, movementType: "out", quantity, unitCost: costPrice,
      note: `POS sale by ${cashierName || "Cashier"}`,
    }, client);
  }

  const order = await POSOrder.create({
    ownerUserId,
    receiptNo,
    date: orderDate,
    cashierName: cashierName || "Cashier",
    customerName: customerName || "Walk-in",
    lineItems,
    subtotal: totalRevenue,
    discount: disc,
    tax: taxAmount,
    totalRevenue: finalRevenue,
    totalCostOfSales,
    profit,
    cashAmount: cash,
    cardAmount: card,
    mobileAmount: mobile,
    totalPaid,
    changeDue,
    paymentStatus,
  }, client);

  if (netCash > 0) {
    await addCash(ownerUserId, {
      date: orderDate,
      direction: "inflow",
      category: "pos_sales",
      amount: netCash,
      description: `POS Receipt #${receiptNo}`,
      party: customerName || "Walk-in",
      paymentMethod: "cash",
      relatedSaleId: order.id,
    }, client);
  }
  if (card > 0) {
    await addCash(ownerUserId, {
      date: orderDate,
      direction: "inflow",
      category: "pos_sales",
      amount: card,
      description: `POS Receipt #${receiptNo}`,
      party: customerName || "Walk-in",
      paymentMethod: "card",
      relatedSaleId: order.id,
    }, client);
  }
  if (mobile > 0) {
    await addCash(ownerUserId, {
      date: orderDate,
      direction: "inflow",
      category: "pos_sales",
      amount: mobile,
      description: `POS Receipt #${receiptNo}`,
      party: customerName || "Walk-in",
      paymentMethod: "mobile",
      relatedSaleId: order.id,
    }, client);
  }

  return { body: { order } };
}));

// POST /api/functions/recordPurchase
router.post("/recordPurchase", transactional(async (req, client) => {
  const ownerUserId = req.user.id;
  const { productId, quantity, unitCost, supplier, date, paymentMethod, note } = req.body || {};

  const qty = amount(quantity);
  const enteredCost = amount(unitCost);
  if (!productId || !validAmount(qty) || qty === 0 || !validAmount(enteredCost)) {
    return invalid("Enter a positive quantity and a valid unit cost");
  }
  const product = await getOwnedProduct(productId, ownerUserId, client);
  if (!product) return invalid("Product not found", 404);

  const hasUnitCost = unitCost !== undefined && unitCost !== null && unitCost !== "";
  const cost = hasUnitCost ? enteredCost : num(product.costPrice);
  const purchaseTotal = moneyRound(qty * cost);
  const purchaseDate = date || today();

  const balanceAfter = await moveStock(ownerUserId, product, {
    date: purchaseDate,
    movementType: "in",
    quantity: qty,
    unitCost: cost,
    note: note || (supplier ? `Purchase from ${supplier}` : "Stock purchase"),
  }, client);

  if (hasUnitCost) {
    await Product.update(ownerUserId, productId, { costPrice: cost }, client);
  }

  await addCash(ownerUserId, {
    date: purchaseDate,
    direction: "outflow",
    category: "purchases",
    amount: purchaseTotal,
    description: `Purchase of ${qty} ${product.unit || "pcs"} ${product.name}`,
    party: supplier || "Supplier",
    paymentMethod,
  }, client);

  await Purchase.create({
    ownerUserId,
    date: purchaseDate,
    productId,
    productName: product.name,
    quantity: qty,
    unitCost: cost,
    totalAmount: purchaseTotal,
    supplier: supplier || "",
    paymentMethod: paymentMethod || "cash",
  }, client);

  return { body: { balanceAfter, amount: purchaseTotal } };
}));

// POST /api/functions/recordExpense
router.post("/recordExpense", transactional(async (req, client) => {
  const ownerUserId = req.user.id;
  const { amount, category, description, productId, date, paymentMethod, party } = req.body || {};

  if (!validAmount(Number(amount)) || Number(amount) <= 0) return invalid("Enter a positive expense amount");

  let productName = "";
  if (productId) {
    const product = await getOwnedProduct(productId, ownerUserId, client);
    if (!product) return invalid("Product not found", 404);
    productName = product.name;
  }
  const expDate = date || today();

  const expense = await Expense.create({
    ownerUserId,
    date: expDate,
    amount: num(amount),
    category: category || "general",
    description: description || "",
    productId: productId || "",
    productName,
  }, client);

  await addCash(ownerUserId, {
    date: expDate,
    direction: "outflow",
    category: category || "general",
    amount: num(amount),
    description: description || "Expense",
    party: party || "",
    paymentMethod,
  }, client);

  return { body: { expense } };
}));

// POST /api/functions/processReturn
router.post("/processReturn", transactional(async (req, client) => {
  const ownerUserId = req.user.id;
  const { originalOrderId, items, reason, reasonNotes, refundMethod, date } = req.body || {};

  if (!originalOrderId || !Array.isArray(items) || items.length === 0) {
    return invalid("Select the original sale and at least one item to return");
  }

  const originalOrder = await POSOrder.get(ownerUserId, originalOrderId, client);
  if (!originalOrder) return invalid("Original sale not found", 404);
  const previousReturns = await SaleReturn.list(ownerUserId, { filter: { originalOrderId } }, client);
  const returned = new Map();
  for (const record of previousReturns) {
    for (const item of record.items || []) {
      returned.set(item.productId, (returned.get(item.productId) || 0) + num(item.quantity));
    }
  }

  const returnDate = date || today();
  const seen = new Set();
  const lines = [];
  for (const item of items) {
    const productId = item?.productId;
    const quantity = amount(item?.quantity);
    const sold = originalOrder.lineItems?.find((line) => line.productId === productId);
    if (!sold || seen.has(productId) || !validAmount(quantity) || quantity === 0) {
      return invalid("Enter one valid return quantity per purchased item");
    }
    seen.add(productId);
    const priorQuantity = returned.get(productId) || 0;
    const totalQuantity = priorQuantity + quantity;
    if (totalQuantity - num(sold.quantity) > 1e-9) return invalid("Return exceeds the quantity remaining for " + sold.productName, 409);
    const product = await getOwnedProduct(productId, ownerUserId, client);
    if (!product) return invalid("Product not found", 404);
    const unitPrice = num(sold.refundUnitPrice ?? sold.unitPrice);
    const refundAmount = moneyRound(moneyRound(totalQuantity * unitPrice) - moneyRound(priorQuantity * unitPrice));
    lines.push({ product, quantity, unitPrice, refundAmount });
  }

  let totalRefund = 0;
  const returnItems = [];
  for (const { product, quantity, unitPrice, refundAmount } of lines) {
    totalRefund += refundAmount;
    await moveStock(ownerUserId, product, {
      date: returnDate, movementType: "in", quantity, unitCost: num(product.costPrice),
      note: `Return — ${reason || "other"}`,
    }, client);
    returnItems.push({ productId: product.id, productName: product.name, quantity, unitPrice, refundAmount });
  }
  totalRefund = moneyRound(totalRefund);

  if (totalRefund > 0 && refundMethod !== "credit") {
    await addCash(ownerUserId, {
      date: returnDate,
      direction: "outflow",
      category: "sales_return",
      amount: totalRefund,
      description: `Return ${originalOrder ? "for Receipt #" + originalOrder.receiptNo : ""}`,
      party: originalOrder?.customerName || "Walk-in",
      paymentMethod: refundMethod || "cash",
      relatedSaleId: originalOrderId || "",
    }, client);
  }

  const returnRecord = await SaleReturn.create({
    ownerUserId,
    date: returnDate,
    originalOrderId: originalOrderId || "",
    originalReceiptNo: originalOrder?.receiptNo || 0,
    customerName: originalOrder?.customerName || "Walk-in",
    items: returnItems,
    totalRefund,
    reason: reason || "other",
    reasonNotes: reasonNotes || "",
    refundMethod: refundMethod || "cash",
  }, client);

  return { body: { returnRecord } };
}));

// POST /api/functions/getDashboard { from, to }
router.post("/getDashboard", async (req, res, next) => {
  try {
    const ownerUserId = req.user.id;
    const { from = "", to = "" } = req.body || {};

    const [sales, cash, products, customers, expenses, suppliers] = await Promise.all([
      Sale.list(ownerUserId, { sort: "-date", limit: 500 }),
      CashTransaction.list(ownerUserId, { sort: "-date", limit: 1000 }),
      Product.list(ownerUserId, { sort: "-created_date", limit: 500 }),
      Customer.list(ownerUserId, { sort: "-created_date", limit: 500 }),
      Expense.list(ownerUserId, { sort: "-date", limit: 500 }),
      Supplier.list(ownerUserId, { sort: "-created_date", limit: 500 }),
    ]);

    const inRange = (d) => (!from || d >= from) && (!to || d <= to);
    const rangeSales = sales.filter((s) => inRange(s.date || ""));
    const rangeCash = cash.filter((c) => inRange(c.date || ""));
    const beforeCash = from ? cash.filter((c) => (c.date || "") < from) : [];

    const sum = (arr, f) => arr.reduce((a, x) => a + num(f(x)), 0);
    const openingBalance =
      sum(
        beforeCash.filter((c) => c.direction === "inflow"),
        (c) => c.amount
      ) -
      sum(
        beforeCash.filter((c) => c.direction === "outflow"),
        (c) => c.amount
      );
    const totalInflow = sum(
      rangeCash.filter((c) => c.direction === "inflow"),
      (c) => c.amount
    );
    const totalOutflow = sum(
      rangeCash.filter((c) => c.direction === "outflow"),
      (c) => c.amount
    );

    const revenue = sum(rangeSales, (s) => s.totalRevenue);
    const costOfSales = sum(rangeSales, (s) => s.costOfSales);
    const profit = sum(rangeSales, (s) => s.profit);

    const profitByProduct = {};
    const dailySales = new Map();
    rangeSales.forEach((s) => {
      const key = s.productName || "Unknown";
      if (!profitByProduct[key]) profitByProduct[key] = { name: key, profit: 0, revenue: 0 };
      profitByProduct[key].profit += num(s.profit);
      profitByProduct[key].revenue += num(s.totalRevenue);

      const day = dailySales.get(s.date) || { date: s.date, totalRevenue: 0, profit: 0 };
      day.totalRevenue += Number(s.totalRevenue) || 0;
      day.profit += Number(s.profit) || 0;
      dailySales.set(s.date, day);
    });

    const cashByCategory = {};
    rangeCash.forEach((c) => {
      const key = c.category || "other";
      if (!cashByCategory[key]) cashByCategory[key] = { category: key, inflow: 0, outflow: 0 };
      cashByCategory[key][c.direction === "inflow" ? "inflow" : "outflow"] += num(c.amount);
    });

    const inventoryValue = products.reduce((a, p) => a + num(p.currentStock) * num(p.costPrice), 0);
    const lowStock = products
      .filter((p) => num(p.currentStock) <= 5)
      .map((p) => ({ name: p.name, currentStock: num(p.currentStock) }));

    const spendByCustomer = {};
    rangeSales.forEach((s) => {
      const key = s.customerName || "Walk-in";
      spendByCustomer[key] = (spendByCustomer[key] || 0) + num(s.totalRevenue);
    });
    const topCustomers = Object.entries(spendByCustomer)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    res.json({
      cashFlow: {
        openingBalance,
        totalInflow,
        totalOutflow,
        closingBalance: openingBalance + totalInflow - totalOutflow,
      },
      sales: {
        revenue,
        costOfSales,
        profit,
        margin: revenue ? (profit / revenue) * 100 : 0,
        count: rangeSales.length,
      },
      suppliers: {
        total: suppliers.length,
        active: suppliers.filter((s) => s.status === "active").length,
        pendingPayable: suppliers.reduce((a, s) => a + num(s.balancePayable), 0),
      },
      profitByProduct: Object.values(profitByProduct)
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 8),
      cashByCategory: Object.values(cashByCategory),
      inventory: { value: inventoryValue, productCount: products.length, lowStock },
      totalExpenses: sum(
        expenses.filter((e) => inRange(e.date || "")),
        (e) => e.amount
      ),
      customerCount: customers.length,
      topCustomers,
      recentSales: rangeSales.slice(0, 5),
      activity: {
        sales: [...dailySales.values()],
        transactions: rangeCash.slice(0, 4).map(({ id, date, category, direction, description, party, amount }) => ({
          id, date, category, direction, description, party, amount,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
