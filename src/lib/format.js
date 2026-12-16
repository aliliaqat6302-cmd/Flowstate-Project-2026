const moneyFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const quantityFormat = new Intl.NumberFormat("en-US");

export const money = (v) => "Rs. " + moneyFormat.format(Number(v) || 0);
export const qty = (v) => quantityFormat.format(Number(v) || 0);

export function today() {
  const date = new Date();
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return [year, month, day].join("-");
}

export function cashAfterChange(order) {
  return Math.max(0, (Number(order.cashAmount) || 0) - (Number(order.changeDue) || 0));
}