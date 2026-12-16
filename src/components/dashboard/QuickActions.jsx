import { Link } from "react-router-dom";
import {
  ShoppingCart,
  Package,
  Receipt,
  Truck,
  Calculator,
  BarChart3,
} from "lucide-react";

const actions = [
  { to: "/pos", label: "Add Sale", icon: ShoppingCart },
  { to: "/products", label: "Add Product", icon: Package },
  { to: "/expenses", label: "Add Expense", icon: Receipt },
  { to: "/purchases", label: "Add Purchase", icon: Truck },
  { to: "/pos", label: "Create Order", icon: Calculator },
  { to: "/cash-flow", label: "View Reports", icon: BarChart3 },
];

export default function QuickActions({ className = "" }) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 ${className}`}>
      {actions.map((a) => (
        <Link
          key={a.label}
          to={a.to}
          className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary hover:shadow-sm active:scale-95"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <a.icon className="h-5 w-5" />
          </div>
          <span className="text-xs font-medium text-foreground">{a.label}</span>
        </Link>
      ))}
    </div>
  );
}