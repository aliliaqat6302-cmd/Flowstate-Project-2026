import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { qty } from "@/lib/format";

export default function InventoryBreakdown({ inventory }) {
  const total = inventory.productCount;
  const out = inventory.lowStock.filter(({ currentStock }) => currentStock <= 0).length;
  const breakdown = [
    { name: "In stock", value: total - inventory.lowStock.length, color: "hsl(var(--stock-healthy))" },
    { name: "Low stock", value: inventory.lowStock.length - out, color: "hsl(var(--stock-low))" },
    { name: "Out of stock", value: out, color: "hsl(var(--stock-empty))" },
  ];
  const segments = total ? breakdown : [{ value: 1, color: "hsl(var(--border))" }];

  return (
    <div className="inventory-breakdown">
      <div className="inventory-donut">
        <div aria-hidden="true" className="inventory-donut-graphic">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <PieChart accessibilityLayer={false}>
              <Pie data={segments} dataKey="value" innerRadius="59%" outerRadius="96%" startAngle={90} endAngle={-270} isAnimationActive={false} stroke="none">
                {segments.map(({ color }) => <Cell key={color} fill={color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="inventory-donut-total"><strong>{qty(total)}</strong><span>Products</span></div>
      </div>
      <dl className="overview-rows inventory-legend">
        {breakdown.map(({ name, value, color }) => (
          <div key={name}>
            <dt><i aria-hidden="true" style={{ backgroundColor: color }} />{name}</dt>
            <dd>{qty(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
