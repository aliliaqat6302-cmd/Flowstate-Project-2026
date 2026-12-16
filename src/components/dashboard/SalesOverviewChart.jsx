import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money } from "@/lib/format";

const monthLabel = new Intl.DateTimeFormat("en", { month: "short", year: "2-digit", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const detailDate = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const detailMonth = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const dayMillis = 86_400_000;

const series = [
  { key: "revenue", label: "Revenue", color: "hsl(var(--chart-1))" },
  { key: "profit", label: "Gross profit", color: "hsl(var(--chart-2))" },
];

function groupSales(sales) {
  const days = new Map();
  for (const sale of sales) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sale.date) || !Number.isFinite(Date.parse(sale.date))) continue;
    const day = days.get(sale.date) || { revenue: 0, profit: 0 };
    day.revenue += Number(sale.totalRevenue) || 0;
    day.profit += Number(sale.profit) || 0;
    days.set(sale.date, day);
  }

  const dates = [...days.keys()].sort();
  if (dates.length === 0) return [];
  const first = Date.parse(dates[0]);
  const span = Math.round((Date.parse(dates.at(-1)) - first) / dayMillis);
  if (span <= 35) {
    return Array.from({ length: span + 1 }, (_, index) => {
      const date = new Date(first + index * dayMillis);
      const amounts = days.get(date.toISOString().slice(0, 10)) ?? { revenue: 0, profit: 0 };
      return { date: dayLabel.format(date), detail: detailDate.format(date), ...amounts };
    });
  }

  const months = new Map();
  for (const date of dates) {
    const month = date.slice(0, 7);
    const totals = months.get(month) || { revenue: 0, profit: 0 };
    const day = days.get(date);
    totals.revenue += day.revenue;
    totals.profit += day.profit;
    months.set(month, totals);
  }

  return Array.from(months, ([month, values]) => {
    const date = new Date(month + "-01");
    return { date: monthLabel.format(date), detail: detailMonth.format(date), ...values };
  });
}

/** @param {import('recharts').TooltipProps<number, string>} props */
function ActivityTooltip({ active, payload }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="chart-tooltip">
      <p>{point.detail}</p>
      {series.map(({ key, label, color }) => (
        <div key={key}>
          <i style={{ background: color }} aria-hidden="true" />
          {label}<strong>{money(point[key])}</strong>
        </div>
      ))}
    </div>
  );
}

export default function SalesOverviewChart({ sales }) {
  const data = groupSales(sales);
  if (data.length === 0) {
    return (
      <div className="overview-chart-empty">
        <div><strong className="text-sm">No sales in this period</strong><p className="overview-message">Completed sales will appear here.</p></div>
      </div>
    );
  }

  return (
    <>
      <div className="overview-chart" role="group" aria-label="Revenue and gross profit by date">
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
          <LineChart data={data} margin={{ top: 9, right: 14, left: 0, bottom: 1 }} accessibilityLayer>
            <CartesianGrid stroke="hsl(var(--border) / .68)" />
            <XAxis dataKey="date" tick={{ fontSize: 13, fill: "hsl(var(--muted-foreground))" }} tickMargin={8} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} minTickGap={16} padding={{ left: 10, right: 10 }} />
            <YAxis width={39} tickFormatter={(value) => numberLabel.format(value)} tick={{ fontSize: 13, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} tickCount={5} />
            <Tooltip content={<ActivityTooltip />} cursor={{ stroke: "hsl(var(--muted-foreground) / .65)", strokeDasharray: "4 4" }} isAnimationActive={false} />
            {series.map(({ key, label, color }) => (
              <Line key={key} type="linear" dataKey={key} name={label} stroke={color} strokeWidth={2} dot={{ r: 3.5, fill: color, strokeWidth: 0 }} activeDot={{ r: 5, fill: color }} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="overview-chart-legend">
        {series.map(({ key, label, color }) => <span key={key}><i style={{ color }} aria-hidden="true" />{label}</span>)}
      </div>
    </>
  );
}
