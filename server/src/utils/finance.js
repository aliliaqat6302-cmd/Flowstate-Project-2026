import { CashTransaction, InventoryMovement, Product } from "../models/entities.js";

export function num(v) {
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

// Records a cash inflow/outflow tied to the current user.
export async function addCash(
  ownerUserId,
  { date, direction, category, amount, description, party, paymentMethod, relatedSaleId },
  client
) {
  return CashTransaction.create({
    ownerUserId,
    date: date || today(),
    direction,
    category: category || "other",
    amount: num(amount),
    description: description || "",
    party: party || "",
    paymentMethod: paymentMethod || "cash",
    relatedSaleId: relatedSaleId || "",
  }, client);
}

// The caller locks the owned product in the transaction before moving stock.
export async function moveStock(ownerUserId, product, { date, movementType, quantity, unitCost, note }, client) {
  const qty = num(quantity);
  const delta = movementType === "in" ? qty : -qty;
  const balanceAfter = num(product.currentStock) + delta;

  await Product.update(ownerUserId, product.id, { currentStock: balanceAfter }, client);

  await InventoryMovement.create({
    ownerUserId,
    date: date || today(),
    productId: product.id,
    productName: product.name,
    movementType,
    quantity: qty,
    unitCost: num(unitCost),
    balanceAfter,
    note: note || "",
  }, client);

  return balanceAfter;
}
