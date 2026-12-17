import ReportsClient from "@/components/ReportsClient";
import { getFinanceSnapshot } from "@/lib/actions";

export default async function ReportsPage() {
  const snapshot = await getFinanceSnapshot();
  const currentMonthKey = new Date().toISOString().slice(0, 7);

  return (
    <ReportsClient
      transactions={snapshot.transactions}
      categories={snapshot.categories}
      currency={snapshot.profile.currency || "IDR"}
      currentMonthKey={currentMonthKey}
    />
  );
}
