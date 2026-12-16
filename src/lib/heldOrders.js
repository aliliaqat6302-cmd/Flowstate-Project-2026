function storageKey(ownerId) {
  return `flowstate:held-orders:${ownerId}`;
}

export function loadHeldOrders(ownerId) {
  try {
    const orders = JSON.parse(localStorage.getItem(storageKey(ownerId)) || "[]");
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

export function saveHeldOrder(ownerId, order) {
  const orders = loadHeldOrders(ownerId);
  const newOrder = { ...order, id: Date.now(), heldAt: new Date().toISOString() };
  orders.unshift(newOrder);
  localStorage.setItem(storageKey(ownerId), JSON.stringify(orders));
  return newOrder;
}

export function removeHeldOrder(ownerId, id) {
  const orders = loadHeldOrders(ownerId).filter((order) => order.id !== id);
  localStorage.setItem(storageKey(ownerId), JSON.stringify(orders));
  return orders;
}

export function clearHeldOrders(ownerId) {
  try {
    localStorage.removeItem(storageKey(ownerId));
  } catch {
    // Account deletion on the server has already succeeded.
  }
}
