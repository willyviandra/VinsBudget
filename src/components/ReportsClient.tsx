"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { formatDateID, formatIDR, formatMonthID } from "@/components/finance-data";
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
} from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import type { Category, Transaction } from "@/types/database";

type ReportsClientProps = {
  transactions: Transaction[];
  categories: Category[];
  currency: string;
  currentMonthKey: string;
};

type PeriodOption = "week" | "month" | "3m" | "year" | "all";
type ChartType = "bar" | "area";

function shiftMonth(monthKey: string, delta: number) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function ReportsClient({
  transactions,
  categories,
  currency,
  currentMonthKey,
}: ReportsClientProps) {
  const { toast } = useToast();
  const [period, setPeriod] = useState<PeriodOption>("month");
  const [chartType, setChartType] = useState<ChartType>("bar");

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const weekStartIso = useMemo(() => {
    const now = new Date();
    const past = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));
    return past.toISOString().slice(0, 10);
  }, []);

  const currentYearPrefix = currentMonthKey.slice(0, 4);

  const scoped = useMemo(() => {
    if (period === "all") return transactions;
    if (period === "week") {
      return transactions.filter((t) => t.transaction_date >= weekStartIso);
    }
    if (period === "year") {
      return transactions.filter((t) => t.transaction_date.startsWith(currentYearPrefix));
    }
    const minMonth = period === "month" ? currentMonthKey : shiftMonth(currentMonthKey, -2);
    return transactions.filter((t) => t.transaction_date.slice(0, 7) >= minMonth);
  }, [transactions, period, currentMonthKey, weekStartIso, currentYearPrefix]);

  const metrics = useMemo(() => {
    const income = scoped
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expense = scoped
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const net = income - expense;
    const savingsRate = income > 0 ? (net / income) * 100 : 0;

    const uniqueDays = new Set(scoped.map((t) => t.transaction_date)).size;
    const avgDailySpend = uniqueDays > 0 ? expense / uniqueDays : 0;

    return { income, expense, net, savingsRate, avgDailySpend, activeDays: uniqueDays };
  }, [scoped]);

  const chartSeries = useMemo(() => {
    const bucket = new Map<string, { income: number; expense: number }>();

    if (period === "week") {
      scoped.forEach((t) => {
        const key = t.transaction_date;
        const entry = bucket.get(key) ?? { income: 0, expense: 0 };
        if (t.type === "income") entry.income += Number(t.amount);
        else entry.expense += Number(t.amount);
        bucket.set(key, entry);
      });
      return Array.from(bucket.keys())
        .sort()
        .map((dateStr) => ({
          label: formatDateID(dateStr).slice(0, 6),
          ...bucket.get(dateStr)!,
        }));
    }

    scoped.forEach((t) => {
      const m = t.transaction_date.slice(0, 7);
      const entry = bucket.get(m) ?? { income: 0, expense: 0 };
      if (t.type === "income") entry.income += Number(t.amount);
      else entry.expense += Number(t.amount);
      bucket.set(m, entry);
    });

    const keys = Array.from(bucket.keys()).sort().slice(-12);
    return keys.map((month) => ({
      label: `${formatMonthID(month).slice(0, 3)} ${month.slice(2, 4)}`,
      ...bucket.get(month)!,
    }));
  }, [scoped, period]);

  const topCategories = useMemo(() => {
    const map = new Map<string, { name: string; color: string; value: number; count: number }>();
    const expenses = scoped.filter((t) => t.type === "expense");
    const total = expenses.reduce((s, t) => s + Number(t.amount), 0);

    expenses.forEach((t) => {
      const cat = t.category_id ? categoryMap.get(t.category_id) : null;
      const key = cat?.id ?? "uncategorized";
      const cur = map.get(key) ?? {
        name: cat?.name ?? "Tanpa kategori",
        color: cat?.color ?? "#73847D",
        value: 0,
        count: 0,
      };
      cur.value += Number(t.amount);
      cur.count += 1;
      map.set(key, cur);
    });

    return Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .map((item) => ({
        ...item,
        percent: total > 0 ? Math.round((item.value / total) * 100) : 0,
      }));
  }, [scoped, categoryMap]);

  const topExpenses = useMemo(
    () =>
      scoped
        .filter((t) => t.type === "expense")
        .sort((a, b) => Number(b.amount) - Number(a.amount))
        .slice(0, 5),
    [scoped],
  );

  function handleExportCsv() {
    if (scoped.length === 0) return;
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      ["Tanggal", "Jenis", "Kategori", "Deskripsi", `Nominal (${currency})`],
      ...scoped.map((tx) => {
        const cat = tx.category_id ? categoryMap.get(tx.category_id)?.name ?? "Tanpa kategori" : "Tanpa kategori";
        return [
          tx.transaction_date,
          tx.type === "income" ? "Pemasukan" : "Pengeluaran",
          cat,
          tx.description,
          String(tx.amount),
        ];
      }),
    ];

    const csvContent = `\uFEFF${rows.map((r) => r.map(escapeCell).join(",")).join("\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vinsbudget-laporan-${period}-${currentMonthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast({ title: "Laporan diekspor", description: `${scoped.length} transaksi diunduh sebagai CSV.` });
  }

  return (
    <PageTransition className="space-y-7 pb-20 lg:pb-8">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            Analitik Arus Kas
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Laporan Keuangan
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Analisis mingguan, bulanan, tahunan, serta distribusi pengeluaran per kategori.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap rounded-2xl border border-[#E5EEE9] bg-white p-1 text-xs font-semibold">
            {(
              [
                ["week", "Mingguan"],
                ["month", "Bulanan"],
                ["3m", "3 Bulan"],
                ["year", "Tahunan"],
                ["all", "Semua"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`rounded-xl px-3 py-1.5 transition ${
                  period === key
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
            onClick={handleExportCsv}
            disabled={scoped.length === 0}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#E5EEE9] bg-white px-4 py-2.5 text-xs font-semibold text-[#102D25] transition hover:border-[#087F5B] hover:bg-[#D8F4E8]/35 disabled:opacity-50"
          >
            <Download size={14} className="text-[#087F5B]" />
            Ekspor CSV
          </button>
        </div>
      </header>

      {/* Ringkasan Angka */}
      <section className="grid gap-4 sm:grid-cols-3">
        <BalanceCard
          label="Arus Kas Bersih"
          amount={Math.abs(metrics.net)}
          currency={currency}
          tone={metrics.net >= 0 ? "gold" : "emerald"}
          badge={metrics.net >= 0 ? "Surplus" : "Defisit"}
          subtitle={`Masuk ${formatIDR(metrics.income, currency)} · Keluar ${formatIDR(metrics.expense, currency)}`}
        />

        <DashboardCard className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
            Rata-Rata Keluar / Hari Aktif
          </p>
          <p className="mt-3 text-2xl font-extrabold text-[#102D25]">
            <AnimatedMoney value={metrics.avgDailySpend} currency={currency} />
          </p>
          <p className="mt-2 text-xs text-[#73847D]">
            Dihitung dari {metrics.activeDays} hari transaksi
          </p>
        </DashboardCard>

        <DashboardCard className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
            Rasio Tabungan
          </p>
          <p className="mt-3 text-2xl font-extrabold tabular-nums text-[#087F5B]">
            {metrics.savingsRate.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-[#73847D]">
            Persentase pemasukan yang tersisa bersih
          </p>
        </DashboardCard>
      </section>

      {scoped.length === 0 ? (
        <DashboardCard hover={false} className="border-dashed p-10 text-center">
          <p className="text-base font-bold text-[#102D25]">
            Belum ada data pada rentang waktu ini
          </p>
          <p className="mt-1 text-sm text-[#73847D]">
            Catat transaksi terlebih dahulu untuk melihat grafik cash flow dan analisis kategori.
          </p>
          <Link
            href="/transactions"
            className="mt-5 inline-block rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Catat transaksi
          </Link>
        </DashboardCard>
      ) : (
        <>
          {/* Grafik Cash Flow Recharts */}
          <DashboardCard>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#102D25]">
                  Grafik Arus Kas & Perbandingan
                </h2>
                <p className="mt-0.5 text-xs text-[#73847D]">
                  Arahkan kursor pada grafik untuk melihat rincian nominal pemasukan & pengeluaran
                </p>
              </div>
              <div className="flex rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-1 text-xs font-semibold">
                {(
                  [
                    ["bar", "Batang"],
                    ["area", "Area"],
                  ] as const
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setChartType(type)}
                    className={`rounded-xl px-3 py-1 transition ${
                      chartType === type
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
              {chartType === "bar" ? (
                <FinancialBarChart data={chartSeries} currency={currency} height={275} />
              ) : (
                <FinancialAreaChart data={chartSeries} currency={currency} height={275} />
              )}
            </div>

            <div className="mt-4 flex gap-5 border-t border-[#E5EEE9] pt-3 text-xs text-[#73847D]">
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

          {/* Analisis Kategori & Pengeluaran Terbesar */}
          <section className="grid gap-6 lg:grid-cols-2">
            <DashboardCard>
              <h2 className="text-base font-bold text-[#102D25]">
                Analisis kategori pengeluaran
              </h2>
              {topCategories.length === 0 ? (
                <p className="mt-4 text-sm text-[#73847D]">
                  Belum ada pengeluaran di rentang waktu ini.
                </p>
              ) : (
                <div className="mt-4 space-y-5">
                  <CategoryDonutChart data={topCategories} currency={currency} height={200} />
                  <div className="space-y-4">
                    {topCategories.map((cat) => (
                      <div key={cat.name}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 font-semibold text-[#102D25]">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            {cat.name}
                            <span className="text-xs font-normal text-[#73847D]">
                              ({cat.count}x)
                            </span>
                          </span>
                          <span className="text-xs font-bold tabular-nums text-[#102D25]">
                            {formatIDR(cat.value, currency)} · {cat.percent}%
                          </span>
                        </div>
                        <AnimatedProgressBar
                          percent={cat.percent}
                          color={cat.color}
                          heightClass="h-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </DashboardCard>

            <DashboardCard>
              <h2 className="text-base font-bold text-[#102D25]">Pengeluaran terbesar</h2>
              {topExpenses.length === 0 ? (
                <p className="mt-4 text-sm text-[#73847D]">
                  Belum ada pengeluaran di rentang waktu ini.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#E5EEE9]">
                  {topExpenses.map((tx) => {
                    const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;
                    return (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#102D25]">
                            {tx.description}
                          </p>
                          <p className="text-xs text-[#73847D]">
                            {cat?.name ?? "Tanpa kategori"} · {formatDateID(tx.transaction_date)}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-[#E46F76]">
                          -{formatIDR(Number(tx.amount), currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </DashboardCard>
          </section>
        </>
      )}
    </PageTransition>
  );
}
