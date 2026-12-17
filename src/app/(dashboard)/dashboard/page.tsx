import DashboardClient from "@/components/DashboardClient";
import { getFinanceSnapshot } from "@/lib/actions";

export default async function DashboardPage() {
  const snapshot = await getFinanceSnapshot();
  const now = new Date();
  const todayIso = now.toISOString().split("T")[0];
  const currentMonthKey = todayIso.slice(0, 7);

  return (
    <DashboardClient
      initialTransactions={snapshot.transactions}
      categories={snapshot.categories}
      budgets={snapshot.budgets}
      savingsGoals={snapshot.savingsGoals}
      savingsTableReady={snapshot.savingsTableReady}
      profile={snapshot.profile}
      currentMonthKey={currentMonthKey}
      todayIso={todayIso}
    />
  );
}
