import { money } from "@/lib/format";
import { displayDate } from "@/components/dashboard/DateRange";

const categories = {
  sales: "Sale",
  pos_sales: "POS sale",
  purchases: "Purchase",
  selling: "Selling expense",
  sales_return: "Return",
  general: "Expense",
};

function categoryName(transaction) {
  const category = transaction.category || "";
  return categories[category] || category.replace(/_/g, " ") || (transaction.direction === "outflow" ? "Outflow" : "Inflow");
}

export default function RecentTransactions({ transactions }) {
  if (transactions.length === 0) return <p className="overview-message py-4">No transactions in this period.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="overview-table">
        <thead>
          <tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Details</th><th scope="col">Amount</th></tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td className="whitespace-nowrap">{displayDate(transaction.date)}</td>
              <td>{categoryName(transaction)}</td>
              <td>{transaction.description || transaction.party || "—"}</td>
              <td className={transaction.direction === "outflow" ? "flow-negative" : undefined}>
                {transaction.direction === "outflow" ? "− " : ""}{money(transaction.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
