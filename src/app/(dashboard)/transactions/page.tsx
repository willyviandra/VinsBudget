import TransactionsClient from "@/components/TransactionsClient";
import { getFinanceSnapshot } from "@/lib/actions";

export default async function TransactionsPage() {
  const snapshot = await getFinanceSnapshot();
  const todayIso = new Date().toISOString().split("T")[0];

  return (
    <TransactionsClient
      initialTransactions={snapshot.transactions}
      categories={snapshot.categories}
      currency={snapshot.profile.currency || "IDR"}
      todayIso={todayIso}
    />
  );
}
