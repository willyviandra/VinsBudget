import BudgetsClient from "@/components/BudgetsClient";
import { getFinanceSnapshot } from "@/lib/actions";

export default async function BudgetsPage() {
  const snapshot = await getFinanceSnapshot();
  const currentMonthKey = new Date().toISOString().slice(0, 7);

  return (
    <BudgetsClient
      initialBudgets={snapshot.budgets}
      categories={snapshot.categories}
      transactions={snapshot.transactions}
      currency={snapshot.profile.currency || "IDR"}
      currentMonthKey={currentMonthKey}
    />
  );
}
