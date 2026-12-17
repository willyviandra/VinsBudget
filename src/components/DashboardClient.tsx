"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { formatDateID, formatIDR, formatMonthID } from "@/components/finance-data";
import { LazyThreeDCoins } from "@/components/three/LazyThreeD";
import { BalanceCard, DashboardCard } from "@/components/ui/Cards";
import {
  CategoryDonutChart,
  FinancialAreaChart,
  FinancialBarChart,
} from "@/components/ui/FinancialChart";
import {
  AnimatedMoney,
  AnimatedProgressBar,
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionContainers";
import { TransactionModal } from "@/components/ui/TransactionModal";
import type { Budget, Category, Profile, SavingsGoal, Transaction } from "@/types/database";

type DashboardClientProps = {
  initialTransactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  savingsTableReady?: boolean;
  profile: Profile & { email: string | null };
  currentMonthKey: string;
  todayIso: string;
};

type RangeOption = "month" | "all";
type ChartView = "area" | "bar";

export default function DashboardClient({
  initialTransactions,
  categories,
  budgets,
  savingsGoals,
  profile,
  currentMonthKey,
  todayIso,
}: DashboardClientProps) {
  const router = useRouter();
  const [transactions, setTransactions] = useState(initialTransactions);
  const [range, setRange] = useState<RangeOption>("month");
  const [chartView, setChartView] = useState<ChartView>("area");
  const [modalOpen, setModalOpen] = useState(false);

  const currency = profile.currency || "IDR";

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((cat) => map.set(cat.id, cat));
    return map;
  }, [categories]);

  const scopedTransactions = useMemo(() => {
    if (range === "all") return transactions;
    return transactions.filter((t) => t.transaction_date.startsWith(currentMonthKey));
  }, [transactions, range, currentMonthKey]);

  const summary = useMemo(() => {
    const income = scopedTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expenses = scopedTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return {
      income,
      expenses,
      balance: income - expenses,
    };
  }, [scopedTransactions]);

  const savingsSummary = useMemo(() => {
    const savedInGoals = savingsGoals.reduce((sum, g) => sum + Number(g.current_amount), 0);
    const totalTarget = savingsGoals.reduce((sum, g) => sum + Number(g.target_amount), 0);
    const overallPct = totalTarget > 0 ? Math.min(Math.round((savedInGoals / totalTarget) * 100), 100) : 0;
    return {
      savedAmount: savingsGoals.length > 0 ? savedInGoals : Math.max(summary.balance, 0),
      totalTarget,
      overallPct,
      hasGoals: savingsGoals.length > 0,
    };
  }, [savingsGoals, summary.balance]);

  const monthlyChartData = useMemo(() => {
    const bucket = new Map<string, { income: number; expense: number }>();
    transactions.forEach((t) => {
      const month = t.transaction_date.slice(0, 7);
      const entry = bucket.get(month) ?? { income: 0, expense: 0 };
      if (t.type === "income") entry.income += Number(t.amount);
      else entry.expense += Number(t.amount);
      bucket.set(month, entry);
    });

    const sortedKeys = Array.from(bucket.keys()).sort().slice(-6);
    if (sortedKeys.length === 0) {
      return [
        {
          label: `${currentMonthKey.slice(5)}/${currentMonthKey.slice(2, 4)}`,
          income: 0,
          expense: 0,
        },
      ];
    }

    return sortedKeys.map((month) => {
      const item = bucket.get(month)!;
      return {
        label: `${formatMonthID(month).slice(0, 3)} ${month.slice(2, 4)}`,
        income: item.income,
        expense: item.expense,
      };
    });
  }, [transactions, currentMonthKey]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, { name: string; color: string; value: number }>();
    const expenses = scopedTransactions.filter((t) => t.type === "expense");
    const totalExpense = expenses.reduce((sum, t) => sum + Number(t.amount), 0);

    expenses.forEach((t) => {
      const cat = t.category_id ? categoryMap.get(t.category_id) : null;
      const key = cat?.id ?? "uncategorized";
      const existing = totals.get(key) ?? {
        name: cat?.name ?? "Tanpa kategori",
        color: cat?.color ?? "#73847D",
        value: 0,
      };
      existing.value += Number(t.amount);
      totals.set(key, existing);
    });

    return Array.from(totals.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        percent: totalExpense > 0 ? Math.round((item.value / totalExpense) * 100) : 0,
      }));
  }, [scopedTransactions, categoryMap]);

  const currentMonthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.month.startsWith(currentMonthKey))
      .map((b) => {
        const cat = categoryMap.get(b.category_id);
        const spent = transactions
          .filter(
            (t) =>
              t.type === "expense" &&
              t.category_id === b.category_id &&
              t.transaction_date.startsWith(currentMonthKey),
          )
          .reduce((sum, t) => sum + Number(t.amount), 0);
        const limit = Number(b.amount);
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        return {
          id: b.id,
          name: cat?.name ?? "Kategori",
          color: cat?.color ?? "#087F5B",
          spent,
          limit,
          pct,
        };
      })
      .slice(0, 4);
  }, [budgets, transactions, categoryMap, currentMonthKey]);

  return (
    <PageTransition className="space-y-7 pb-20 lg:pb-8">
      {/* 1. Welcome Section & 12. Quick Actions */}
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5EEE9] bg-white px-3 py-1 text-xs font-semibold text-[#087F5B]">
            <span className="h-2 w-2 rounded-full bg-[#20B486]" />
            {formatMonthID(currentMonthKey)}
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#102D25] sm:text-3xl">
            Halo, {profile.full_name?.trim() || "Pengguna"}
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Pantau saldo, arus kas, progres anggaran, dan target tabungan Anda hari ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-2xl border border-[#E5EEE9] bg-white p-1 text-xs font-semibold">
            {(
              [
                ["month", "Bulan ini"],
                ["all", "Semua waktu"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  range === key
                    ? "bg-[#063B2D] text-white"
                    : "text-[#73847D] hover:text-[#102D25]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D]"
          >
            <Plus size={16} />
            Catat transaksi
          </button>

          <Link
            href="/budgets"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E5EEE9] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#102D25] transition hover:border-[#20B486] hover:bg-[#D8F4E8]/35"
          >
            <WalletCards size={14} className="text-[#087F5B]" />
            Anggaran
          </Link>

          <Link
            href="/savings"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E5EEE9] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#102D25] transition hover:border-[#D9B85B] hover:bg-[#FDF8E8]/60"
          >
            <PiggyBank size={14} className="text-[#B8922E]" />
            Tabungan
          </Link>
        </div>
      </header>

      {/* 2-5. Empat Kartu KPI Utama (Saldo, Pemasukan, Pengeluaran, Tabungan) */}
      <StaggerGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <BalanceCard
            label={range === "month" ? "Saldo Bersih Bulan Ini" : "Total Saldo Bersih"}
            amount={summary.balance}
            currency={currency}
            tone="gold"
            badge="Aset Bersih"
            subtitle={`${scopedTransactions.length} transaksi tercatat`}
          />
        </StaggerItem>

        <StaggerItem>
          <DashboardCard className="h-full">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
                Total Pemasukan
              </p>
              <span className="rounded-xl bg-[#D8F4E8] p-2 text-[#087F5B]">
                <TrendingUp size={16} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#20A879]">
              <AnimatedMoney value={summary.income} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-[#73847D]">
              {scopedTransactions.filter((t) => t.type === "income").length} transaksi masuk
            </p>
          </DashboardCard>
        </StaggerItem>

        <StaggerItem>
          <DashboardCard className="h-full">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
                Total Pengeluaran
              </p>
              <span className="rounded-xl bg-[#FDF2F3] p-2 text-[#E46F76]">
                <TrendingDown size={16} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#E46F76]">
              <AnimatedMoney value={summary.expenses} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-[#73847D]">
              {scopedTransactions.filter((t) => t.type === "expense").length} transaksi keluar
            </p>
          </DashboardCard>
        </StaggerItem>

        <StaggerItem>
          <DashboardCard className="h-full border-[#D9B85B]/45 bg-gradient-to-br from-white to-[#FDF8E8]/55">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
                Total Tabungan
              </p>
              <span className="rounded-xl bg-[#FDF8E8] p-2 text-[#B8922E]">
                <PiggyBank size={16} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#B8922E]">
              <AnimatedMoney value={savingsSummary.savedAmount} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-[#73847D]">
              {savingsSummary.hasGoals
                ? `${savingsSummary.overallPct}% dari ${savingsGoals.length} target tabungan`
                : "Surplus kas siap dialokasikan"}
            </p>
          </DashboardCard>
        </StaggerItem>
      </StaggerGrid>

      {/* 6-7. Grafik Arus Kas & Pemasukan/Pengeluaran + Ilustrasi Pertumbuhan 3D */}
      <section className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        <DashboardCard>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#102D25]">
                Grafik Pemasukan & Arus Kas
              </h2>
              <p className="mt-0.5 text-xs text-[#73847D]">
                Pergerakan 6 bulan terakhir dari data transaksi nyata Anda
              </p>
            </div>

            <div className="flex rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-1 text-xs font-semibold">
              {(
                [
                  ["area", "Area"],
                  ["bar", "Batang"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartView(mode)}
                  className={`rounded-xl px-3 py-1 transition ${
                    chartView === mode
                      ? "bg-[#063B2D] text-white"
                      : "text-[#73847D] hover:text-[#102D25]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            {chartView === "area" ? (
              <FinancialAreaChart data={monthlyChartData} currency={currency} height={255} />
            ) : (
              <FinancialBarChart data={monthlyChartData} currency={currency} height={255} />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-[#E5EEE9] pt-3 text-xs text-[#73847D]">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#087F5B]" />
              Pemasukan
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E46F76]" />
              Pengeluaran
            </span>
          </div>
        </DashboardCard>

        {/* Ilustrasi Pertumbuhan 3D + Target Tabungan Ringkas */}
        <DashboardCard className="flex flex-col justify-between bg-gradient-to-br from-white via-[#F7FAF8] to-[#D8F4E8]/40">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#102D25]">
                  Pertumbuhan & Tabungan
                </h2>
                <p className="mt-0.5 text-xs text-[#73847D]">
                  Visualisasi aset emerald & target dana Anda
                </p>
              </div>
              <Link
                href="/savings"
                className="text-xs font-semibold text-[#087F5B] hover:underline"
              >
                Kelola target →
              </Link>
            </div>

            <div className="mt-3 overflow-hidden rounded-2xl border border-[#E5EEE9] bg-white/75">
              <LazyThreeDCoins className="h-[195px] w-full" />
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-[#E5EEE9] bg-white p-4">
            {savingsGoals.length === 0 ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#102D25]">
                    Belum ada target tabungan
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#73847D]">
                    Buat target dana darurat atau tujuan finansial Anda.
                  </p>
                </div>
                <Link
                  href="/savings"
                  className="shrink-0 rounded-xl bg-[#087F5B] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Buat target
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#102D25]">
                    {savingsGoals[0].title}
                  </span>
                  <span className="font-bold tabular-nums text-[#B8922E]">
                    {formatIDR(Number(savingsGoals[0].current_amount), currency)} /{" "}
                    {formatIDR(Number(savingsGoals[0].target_amount), currency)}
                  </span>
                </div>
                <AnimatedProgressBar
                  percent={
                    Number(savingsGoals[0].target_amount) > 0
                      ? Math.round(
                          (Number(savingsGoals[0].current_amount) /
                            Number(savingsGoals[0].target_amount)) *
                            100,
                        )
                      : 0
                  }
                  color="#D9B85B"
                  heightClass="h-2"
                />
              </div>
            )}
          </div>
        </DashboardCard>
      </section>

      {/* 8-10. Kategori Pengeluaran, Progress Anggaran, & Transaksi Terbaru */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Kategori Pengeluaran */}
        <DashboardCard>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102D25]">Kategori pengeluaran</h2>
            <Link href="/reports" className="text-xs font-semibold text-[#087F5B] hover:underline">
              Laporan
            </Link>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#E5EEE9] bg-[#F7FAF8] p-6 text-center">
              <p className="text-sm font-semibold text-[#102D25]">Belum ada pengeluaran</p>
              <p className="mt-1 text-xs text-[#73847D]">
                Catat pengeluaran agar distribusi kategori tampil di sini.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              <CategoryDonutChart data={categoryBreakdown} currency={currency} height={175} />
              <div className="space-y-3">
                {categoryBreakdown.map((item) => (
                  <div key={item.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-semibold text-[#102D25]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="tabular-nums text-[#73847D]">
                        {formatIDR(item.value, currency)} ({item.percent}%)
                      </span>
                    </div>
                    <AnimatedProgressBar
                      percent={item.percent}
                      color={item.color}
                      heightClass="h-1.5"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </DashboardCard>

        {/* Progress Anggaran */}
        <DashboardCard>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102D25]">Progress anggaran</h2>
            <Link href="/budgets" className="text-xs font-semibold text-[#087F5B] hover:underline">
              Kelola
            </Link>
          </div>

          {currentMonthBudgets.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#E5EEE9] bg-[#F7FAF8] p-6 text-center">
              <p className="text-sm font-semibold text-[#102D25]">Belum ada anggaran aktif</p>
              <p className="mt-1 text-xs text-[#73847D]">
                Tetapkan batas belanja per kategori agar pengeluaran tetap terkontrol.
              </p>
              <Link
                href="/budgets"
                className="mt-4 inline-block rounded-2xl bg-[#063B2D] px-4 py-2 text-xs font-semibold text-white"
              >
                Atur anggaran
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {currentMonthBudgets.map((b) => {
                const over = b.spent > b.limit;
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/60 p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#102D25]">{b.name}</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          over ? "text-[#E46F76]" : "text-[#087F5B]"
                        }`}
                      >
                        {b.pct}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] tabular-nums text-[#73847D]">
                      {formatIDR(b.spent, currency)} / {formatIDR(b.limit, currency)}
                    </p>
                    <AnimatedProgressBar
                      percent={b.pct}
                      color={over ? "#E46F76" : "#0B956D"}
                      heightClass="h-2"
                      className="mt-2.5"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </DashboardCard>

        {/* Transaksi Terbaru */}
        <DashboardCard>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102D25]">Transaksi terbaru</h2>
            <Link
              href="/transactions"
              className="text-xs font-semibold text-[#087F5B] hover:underline"
            >
              Semua transaksi
            </Link>
          </div>

          {transactions.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#E5EEE9] bg-[#F7FAF8] p-6 text-center">
              <p className="text-sm font-semibold text-[#102D25]">Buku kas masih kosong</p>
              <p className="mt-1 text-xs text-[#73847D]">
                Mulai catat pemasukan atau pengeluaran pertama Anda sekarang.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="mt-4 rounded-2xl bg-[#087F5B] px-4 py-2 text-xs font-semibold text-white"
              >
                Catat sekarang
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#E5EEE9]">
              {transactions.slice(0, 5).map((item) => {
                const cat = item.category_id ? categoryMap.get(item.category_id) : null;
                const isIncome = item.type === "income";
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                          isIncome
                            ? "bg-[#D8F4E8] text-[#087F5B]"
                            : "bg-[#FDF2F3] text-[#E46F76]"
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#102D25]">
                          {item.description}
                        </p>
                        <p className="text-[11px] text-[#73847D]">
                          {cat?.name ?? "Tanpa kategori"} · {formatDateID(item.transaction_date)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums ${
                        isIncome ? "text-[#20A879]" : "text-[#E46F76]"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatIDR(Number(item.amount), currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </DashboardCard>
      </section>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        currency={currency}
        todayIso={todayIso}
        onSaved={(created) => {
          setTransactions((prev) => [created, ...prev]);
          router.refresh();
        }}
      />
    </PageTransition>
  );
}
