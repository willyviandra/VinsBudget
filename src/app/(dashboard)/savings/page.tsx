import SavingsClient from "@/components/SavingsClient";
import { getFinanceSnapshot } from "@/lib/actions";

export default async function SavingsPage() {
  const snapshot = await getFinanceSnapshot();
  const todayIso = new Date().toISOString().split("T")[0];

  return (
    <SavingsClient
      initialGoals={snapshot.savingsGoals}
      tableReady={snapshot.savingsTableReady}
      currency={snapshot.profile.currency || "IDR"}
      todayIso={todayIso}
    />
  );
}
