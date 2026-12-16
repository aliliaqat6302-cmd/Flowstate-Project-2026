import { cn } from "@/lib/utils";
import { money } from "@/lib/format";

/** @param {{ label: string, value: string | number, hint?: string, tone?: 'default' | 'positive' | 'negative', isMoney?: boolean, icon?: import('lucide-react').LucideIcon }} props */
export default function StatCard({ label, value, hint, tone = "default", isMoney = true, icon: Icon }) {
  return (
    <div className="flow-stat">
      {Icon ? <Icon className="flow-stat-icon" aria-hidden="true" /> : null}
      <div className="flow-stat-body">
        <div className="flow-stat-label">{label}</div>
        <div className={cn("flow-stat-value", tone === "positive" && "flow-positive", tone === "negative" && "flow-negative")}>
          {isMoney ? money(value) : value}
        </div>
        {hint ? <p>{hint}</p> : null}
      </div>
    </div>
  );
}
