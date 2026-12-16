import { Suspense, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Box, Boxes, ChevronDown, Home, Menu, Monitor, PanelLeftClose, PanelLeftOpen, Printer, Receipt, Settings, ShoppingCart, Truck, UserRound, Users, Wallet } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/lib/AuthContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import Brand from "@/components/Brand";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/layout/TopBar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { preloadWorkspaceRoute } from "@/lib/workspaceRoutes";

const navigation = [
  { to: "/", label: "Overview", icon: Home, keywords: ["dashboard", "home"] },
  { to: "/pos", label: "Point of sale", icon: Monitor, keywords: ["POS", "checkout"] },
  { to: "/sales", label: "Sales", icon: BarChart3, keywords: ["orders", "returns", "sale receipts"] },
  { to: "/products", label: "Products", icon: Box, keywords: ["catalog", "items"] },
  { to: "/inventory", label: "Inventory", icon: Boxes, keywords: ["stock"] },
  { to: "/purchases", label: "Purchases", icon: ShoppingCart, keywords: ["purchase receipts"] },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/suppliers", label: "Suppliers", icon: Truck },
  { to: "/cash-flow", label: "Cash flow", icon: Wallet },
  { to: "/expenses", label: "Expenses", icon: Receipt },
  { to: "/payment-receipts", label: "Payment receipts", icon: Receipt },
  { to: "/reprint-receipt", label: "Reprint receipts", icon: Printer, keywords: ["print", "POS reprint"] },
  { to: "/settings", label: "Settings", icon: Settings },
];
const newCustomer = { to: "/new-customer", label: "New customer", icon: UserRound };
const pages = [...navigation, newCustomer];
const bottom = [
  { to: "/", label: "Home", icon: Home },
  { to: "/sales", label: "Sales", icon: BarChart3 },
  { to: "/products", label: "Products", icon: Box },
  { to: "/pos", label: "POS", icon: Monitor },
];

function RailLink({ item, collapsed, onSelect }) {
  const { to, label, icon: Icon } = item;
  return (
    <NavLink
      to={to}
      end={to === "/"}
      title={collapsed ? label : undefined}
      aria-label={label}
      className="rail-link"
      onClick={onSelect}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") preloadWorkspaceRoute(to); }}
      onFocus={() => preloadWorkspaceRoute(to)}
    >
      <Icon aria-hidden="true" />
      {collapsed ? null : <span>{label}</span>}
    </NavLink>
  );
}

/** @param {{ collapsed?: boolean, onSelect?: () => void, onToggleSidebar?: () => void, workspace: string, demo?: boolean }} props */
function SideNav({ collapsed = false, onSelect, onToggleSidebar, workspace, demo }) {
  return (
    <div className={cn("flow-rail", collapsed && "rail-collapsed")}>
      <div className="rail-brand"><Brand compact={collapsed} /></div>
      {!collapsed && (
        <div className="rail-workspace">
          <p>Workspace</p>
          <DropdownMenu>
            <DropdownMenuTrigger className="rail-workspace-trigger" aria-label="Workspace options">
              <span>{workspace}</span><ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-44">
              <DropdownMenuLabel>{workspace}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <NavLink to="/settings" onClick={onSelect}><Settings className="mr-2 size-4" aria-hidden="true" />Workspace settings</NavLink>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <nav aria-label="Workspace navigation" className="rail-main">
        {navigation.map((item) => (
          <RailLink key={item.to} item={item} collapsed={collapsed} onSelect={onSelect} />
        ))}
      </nav>
      <div className="rail-footer">
        {!collapsed && (
          <div className="rail-footer-label">
            <Monitor aria-hidden="true" />
            <div>Local workspace{demo && <small>Demo data</small>}</div>
          </div>
        )}
        {onToggleSidebar && (
          <button type="button" className="flow-icon-button" onClick={onToggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const page = pages.find(({ to }) => to === pathname);
  const { user } = useAuth();
  const { data: branches } = useQuery({
    queryKey: ["workspace-branches", user?.id],
    queryFn: () => api.entities.Branch.list("-created_date", 10),
    staleTime: 60_000,
  });
  const branch = branches?.find((item) => item.isDefault) || branches?.[0];
  const demo = user?.email?.endsWith("@flowstate.local") && user.email.startsWith("preview-");
  const workspace = branch?.businessName || branch?.branchName || (demo ? "Demo workspace" : "Local workspace");

  return (
    <div className={cn("flow-app", collapsed && "flow-app-collapsed")}>
      <a href="#workspace-content" className="flow-skip">Skip to content</a>
      <aside className="flow-desktop-rail"><SideNav collapsed={collapsed} onToggleSidebar={() => setCollapsed((current) => !current)} workspace={workspace} demo={demo} /></aside>
      <div className="flow-workspace">
        <TopBar
          page={page?.label}
          pages={pages}
          workspace={workspace}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main id="workspace-content" tabIndex={-1} className="flow-main">
          <Suspense fallback={<div role="status" aria-label="Loading page" className="grid gap-4"><Skeleton className="h-14 w-52" /><Skeleton className="h-64" /></div>}>
            <PageTransition />
          </Suspense>
        </main>
      </div>
      <nav className="flow-mobile-nav" aria-label="Quick navigation">
        {bottom.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"}>
            <Icon aria-hidden="true" />{label}
          </NavLink>
        ))}
        <button type="button" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen}>
          <Menu aria-hidden="true" />More
        </button>
      </nav>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flow-mobile-sheet">
          <SheetTitle className="sr-only">Workspace menu</SheetTitle>
          <SheetDescription className="sr-only">Navigate to a section of FlowState.</SheetDescription>
          <SideNav onSelect={() => setMenuOpen(false)} workspace={workspace} demo={demo} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
