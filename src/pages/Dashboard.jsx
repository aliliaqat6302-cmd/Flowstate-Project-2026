import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CircleDollarSign, Package, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { api } from "@/api/client";
import DateRange, { allDates } from "@/components/dashboard/DateRange";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import PageHeader from "@/components/ui-kit/PageHeader";
import Panel from "@/components/ui-kit/Panel";
import StatCard from "@/components/ui-kit/StatCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { money, qty } from "@/lib/format";

const SalesOverviewChart = lazy(() => import("@/components/dashboard/SalesOverviewChart"));
const InventoryBreakdown = lazy(() => import("@/components/dashboard/InventoryBreakdown"));

/** @param {{ rows: { label: string, value: import('react').ReactNode, tone?: string, icon?: import('lucide-react').LucideIcon }[], empty?: string }} props */
function DataRows({ rows, empty }) {
  if (rows.length === 0) return <p className="overview-message">{empty}</p>;
  return (
    <dl className="overview-rows">
      {rows.map(({ label, value, tone, icon: Icon }, index) => (
        <div key={label + index}>
          <dt>{Icon ? <Icon aria-hidden="true" /> : null}{label}</dt><dd className={tone}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ViewLink({ to, children }) {
  return <Link to={to} className="flow-text-link">{children}<ArrowRight aria-hidden="true" /></Link>;
}

export default function Dashboard() {
  const [range, setRange] = useState(allDates);
  const dashboard = useQuery({
    queryKey: ["overview", range],
    queryFn: async () => (await api.functions.invoke("getDashboard", range)).data,
    placeholderData: keepPreviousData,
  });
  const { data } = dashboard;

  return (
    <div className="overview" aria-busy={dashboard.isPlaceholderData}>
      <PageHeader
        title="Business overview"
        description="Track your sales, inventory and cash flow."
      />
      {dashboard.isError ? (
        <Panel title="Overview unavailable" action={<DateRange range={range} onChange={setRange} />}>
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p className="overview-message">We couldn’t load the overview.</p>
            <Button variant="outline" onClick={() => dashboard.refetch()}>Try again</Button>
          </div>
        </Panel>
      ) : !data ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading business overview">
          <Skeleton className="h-24" /><Skeleton className="h-64" /><Skeleton className="h-36" />
        </div>
      ) : (
        <>
          <section className="overview-metrics" aria-label="Business totals">
            <StatCard label="Revenue" icon={ShoppingBag} value={data.sales.revenue} hint={qty(data.sales.count) + " sales"} />
            <StatCard label="Gross profit" icon={TrendingUp} value={data.sales.profit} hint={data.sales.margin.toFixed(1) + "% margin"} />
            <StatCard label="Cash balance" icon={Wallet} value={data.cashFlow.closingBalance} />
            <StatCard label="Inventory value" icon={Package} value={data.inventory.value} hint={qty(data.inventory.productCount) + " products"} />
          </section>

          <div className="overview-grid">
            <Panel title="Sales activity" action={<DateRange range={range} onChange={setRange} />}>
              <Suspense fallback={<Skeleton className="overview-chart" />}>
                <SalesOverviewChart sales={data.activity.sales} />
              </Suspense>
            </Panel>
            <Panel title="Inventory breakdown">
              <Suspense fallback={<Skeleton className="h-40" />}>
                <InventoryBreakdown inventory={data.inventory} />
              </Suspense>
            </Panel>
          </div>

          <div className="overview-records">
            <Panel title="Recent transactions" action={<ViewLink to="/cash-flow">View cash flow</ViewLink>}>
              <RecentTransactions transactions={data.activity.transactions} />
            </Panel>
            <Panel title="Cash position" className="overview-cash">
              <DataRows rows={[
                { label: "Opening balance", icon: Wallet, value: money(data.cashFlow.openingBalance) },
                { label: "Cash inflow", icon: ArrowDownLeft, value: "+ " + money(data.cashFlow.totalInflow), tone: "flow-positive" },
                { label: "Cash outflow", icon: ArrowUpRight, value: "− " + money(data.cashFlow.totalOutflow), tone: "flow-negative" },
                { label: "Closing balance", icon: CircleDollarSign, value: money(data.cashFlow.closingBalance) },
              ]} />
            </Panel>
          </div>

          <div className="overview-details">
            <Panel title="Top products" subtitle="By gross profit">
              <DataRows empty="No product sales yet." rows={data.profitByProduct.slice(0, 5).map((product) => ({ label: product.name, value: money(product.profit) }))} />
            </Panel>
            <Panel title="Top customers" subtitle="By total spend">
              <DataRows empty="No customer sales yet." rows={data.topCustomers.map((customer) => ({ label: customer.name, value: money(customer.total) }))} />
            </Panel>
            <Panel title="Inventory" action={<ViewLink to="/inventory">View</ViewLink>}>
              <DataRows rows={[
                { label: "Products tracked", value: qty(data.inventory.productCount) },
                { label: "Low stock", value: qty(data.inventory.lowStock.length) },
                ...data.inventory.lowStock.slice(0, 3).map((product) => ({ label: product.name, value: qty(product.currentStock), tone: "flow-negative" })),
              ]} />
            </Panel>
            <Panel title="Suppliers" action={<ViewLink to="/suppliers">View</ViewLink>}>
              <DataRows rows={[
                { label: "Total suppliers", value: qty(data.suppliers?.total) },
                { label: "Active suppliers", value: qty(data.suppliers?.active) },
                { label: "Pending payable", value: money(data.suppliers?.pendingPayable) },
              ]} />
            </Panel>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1">
            <ViewLink to="/products">Add a product</ViewLink>
            <ViewLink to="/purchases">Record purchase</ViewLink>
            <ViewLink to="/expenses">Record expense</ViewLink>
            <span className="overview-message ml-auto">Cost of sales {money(data.sales.costOfSales)}</span>
          </div>
        </>
      )}
    </div>
  );
}
