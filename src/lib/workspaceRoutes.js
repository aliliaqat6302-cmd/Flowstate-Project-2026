import { lazy } from "react";

const loadLayout = () => import("@/components/Layout");

const pageLoaders = {
  "/": () => import("@/pages/Dashboard"),
  "/sales": () => import("@/pages/Sales"),
  "/products": () => import("@/pages/Products"),
  "/customers": () => import("@/pages/Customers"),
  "/cash-flow": () => import("@/pages/CashFlow"),
  "/inventory": () => import("@/pages/Inventory"),
  "/expenses": () => import("@/pages/Expenses"),
  "/purchases": () => import("@/pages/Purchases"),
  "/suppliers": () => import("@/pages/Suppliers"),
  "/pos": () => import("@/pages/POS"),
  "/reprint-receipt": () => import("@/pages/ReprintReceipt"),
  "/payment-receipts": () => import("@/pages/PaymentReceipts"),
  "/settings": () => import("@/pages/Settings"),
  "/new-customer": () => import("@/pages/NewCustomer"),
};

export const WorkspaceLayout = lazy(loadLayout);
export const workspaceRoutes = Object.entries(pageLoaders).map(([path, load]) => ({ path, Page: lazy(load) }));

export function preloadWorkspaceRoute(path) {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, "").toLowerCase() || "/";
  const loadPage = pageLoaders[pathname];
  if (!loadPage) return false;

  // Start both imports before the auth check finishes or the link is clicked.
  // A speculative preload failure is handled by the normal route load.
  void Promise.all([loadLayout(), loadPage()]).catch(() => {});
  return true;
}
