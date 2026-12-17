"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Calendar, Plus, RotateCcw, Search, X } from "lucide-react";
import { formatDateID, formatIDR } from "@/components/finance-data";
import { BalanceCard, DashboardCard } from "@/components/ui/Cards";
import {
  AnimatedMoney,
  ModalShell,
  PageTransition,
} from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { TransactionModal } from "@/components/ui/TransactionModal";
import { TransactionTable } from "@/components/ui/TransactionTable";
import { deleteTransaction } from "@/lib/actions";
import type { Category, Transaction } from "@/types/database";

type TransactionsClientProps = {
  initialTransactions: Transaction[];
  categories: Category[];
  currency: string;
  todayIso: string;
};

export default function TransactionsClient({
  initialTransactions,
  categories,
  currency,
  todayIso,
}: TransactionsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState(initialTransactions);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [inspectTx, setInspectTx] = useState<Transaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (categoryFilter !== "all" && (item.category_id || "none") !== categoryFilter) {
        return false;
      }
      if (dateFrom && item.transaction_date < dateFrom) return false;
      if (dateTo && item.transaction_date > dateTo) return false;
      if (!q) return true;
      const catName = item.category_id ? categoryMap.get(item.category_id)?.name ?? "" : "";
      return (
        item.description.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }, [transactions, query, typeFilter, categoryFilter, dateFrom, dateTo, categoryMap]);

  const totals = useMemo(() => {
    const income = filtered
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expense = filtered
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  const hasActiveFilter =
    query.trim() !== "" ||
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    dateFrom !== "" ||
    dateTo !== "";

  function resetFilters() {
    setQuery("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setDateFrom("");
    setDateTo("");
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      if (inspectTx?.id === id) setInspectTx(null);
      toast({ title: "Transaksi dihapus", tone: "info" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus transaksi.");
    }
  }

  const inspectedCategory = inspectTx?.category_id
    ? categoryMap.get(inspectTx.category_id)
    : null;

  return (
    <PageTransition className="space-y-6 pb-20 lg:pb-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            Riwayat Arus Kas
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Transaksi
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Kelola catatan pemasukan dan pengeluaran lengkap dengan filter kategori & tanggal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="inline-flex w-fit items-center gap-2 rounded-2xl bg-[#087F5B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D]"
        >
          <Plus size={16} />
          Tambah transaksi
        </button>
      </header>

      {/* Ringkasan Hasil Filter */}
      <section className="grid gap-4 sm:grid-cols-3">
        <DashboardCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
            Total Pemasukan
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#20A879]">
            <AnimatedMoney value={totals.income} currency={currency} prefix="+" />
          </p>
        </DashboardCard>

        <DashboardCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
            Total Pengeluaran
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#E46F76]">
            <AnimatedMoney value={totals.expense} currency={currency} prefix="-" />
          </p>
        </DashboardCard>

        <BalanceCard
          label="Selisih Bersih"
          amount={Math.abs(totals.net)}
          currency={currency}
          tone={totals.net >= 0 ? "gold" : "emerald"}
          badge={totals.net >= 0 ? "Surplus" : "Defisit"}
          subtitle={`${filtered.length} transaksi ditampilkan`}
        />
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]"
        >
          {error}
        </p>
      )}

      {/* Filter Pencarian, Jenis, Kategori & Rentang Tanggal */}
      <DashboardCard hover={false} className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center gap-2.5 rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] px-3.5 py-2.5">
            <Search size={16} className="shrink-0 text-[#73847D]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari deskripsi atau nama kategori…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#73847D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | "income" | "expense")}
              aria-label="Filter jenis transaksi"
              className="rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] px-3.5 py-2.5 text-xs font-semibold text-[#102D25] outline-none focus:border-[#0B956D]"
            >
              <option value="all">Semua jenis</option>
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori"
              className="rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] px-3.5 py-2.5 text-xs font-semibold text-[#102D25] outline-none focus:border-[#0B956D]"
            >
              <option value="all">Semua kategori</option>
              <option value="none">Tanpa kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[#E5EEE9] pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#73847D]">
            <Calendar size={14} />
            Filter tanggal:
          </span>
          <label className="flex items-center gap-2 text-[#73847D]">
            Dari
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-[#E5EEE9] bg-[#F7FAF8] px-2.5 py-1.5 text-xs text-[#102D25] outline-none focus:border-[#0B956D]"
            />
          </label>
          <label className="flex items-center gap-2 text-[#73847D]">
            Sampai
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-[#E5EEE9] bg-[#F7FAF8] px-2.5 py-1.5 text-xs text-[#102D25] outline-none focus:border-[#0B956D]"
            />
          </label>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-xl border border-[#E5EEE9] px-3 py-1.5 font-semibold text-[#087F5B] transition hover:bg-[#D8F4E8]/50"
            >
              <RotateCcw size={12} />
              Reset filter
            </button>
          )}
        </div>
      </DashboardCard>

      {/* Tabel / Daftar Transaksi */}
      {filtered.length === 0 ? (
        <DashboardCard hover={false} className="border-dashed p-10 text-center">
          <p className="text-base font-bold text-[#102D25]">
            {transactions.length === 0
              ? "Belum ada transaksi tercatat"
              : "Tidak ada transaksi yang cocok dengan filter"}
          </p>
          <p className="mt-1 text-sm text-[#73847D]">
            {transactions.length === 0
              ? "Tambahkan pemasukan atau pengeluaran pertama Anda untuk memulai."
              : "Coba ubah kata kunci pencarian, kategori, atau rentang tanggal."}
          </p>
          {transactions.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
              className="mt-5 rounded-2xl bg-[#087F5B] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Tambah transaksi pertama
            </button>
          )}
        </DashboardCard>
      ) : (
        <TransactionTable
          transactions={filtered}
          categoryMap={categoryMap}
          currency={currency}
          confirmDeleteId={confirmDeleteId}
          onInspect={(tx) => setInspectTx(tx)}
          onEdit={(tx) => {
            setEditingTx(tx);
            setModalOpen(true);
          }}
          onAskDelete={(id) => setConfirmDeleteId(id)}
          onConfirmDelete={handleDelete}
          onCancelDelete={() => setConfirmDeleteId(null)}
        />
      )}

      {/* Modal Tambah / Edit */}
      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        currency={currency}
        todayIso={todayIso}
        editingTransaction={editingTx}
        onSaved={(saved, isEdit) => {
          if (isEdit) {
            setTransactions((prev) => prev.map((row) => (row.id === saved.id ? saved : row)));
          } else {
            setTransactions((prev) => [saved, ...prev]);
          }
          router.refresh();
        }}
      />

      {/* Modal Detail Transaksi */}
      <ModalShell open={Boolean(inspectTx)} onClose={() => setInspectTx(null)}>
        {inspectTx && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    inspectTx.type === "income"
                      ? "bg-[#D8F4E8] text-[#087F5B]"
                      : "bg-[#FDF2F3] text-[#E46F76]"
                  }`}
                >
                  {inspectTx.type === "income" ? "Pemasukan" : "Pengeluaran"}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-[#102D25]">
                  {inspectTx.description}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectTx(null)}
                aria-label="Tutup detail"
                className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-4">
              <p className="text-xs text-[#73847D]">Nominal Transaksi</p>
              <p
                className={`mt-1 text-2xl font-extrabold tabular-nums ${
                  inspectTx.type === "income" ? "text-[#20A879]" : "text-[#E46F76]"
                }`}
              >
                {inspectTx.type === "income" ? "+" : "-"}
                {formatIDR(Number(inspectTx.amount), currency)}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#73847D]">Kategori</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-[#102D25]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: inspectedCategory?.color ?? "#73847D" }}
                  />
                  {inspectedCategory?.name ?? "Tanpa kategori"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#73847D]">Tanggal</dt>
                <dd className="mt-1 font-semibold text-[#102D25]">
                  {formatDateID(inspectTx.transaction_date)}
                </dd>
              </div>
            </dl>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = inspectTx;
                  setInspectTx(null);
                  setEditingTx(target);
                  setModalOpen(true);
                }}
                className="flex-1 rounded-2xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#063B2D]"
              >
                Ubah transaksi
              </button>
              <button
                type="button"
                onClick={() => setInspectTx(null)}
                className="rounded-2xl border border-[#E5EEE9] px-4 py-2.5 text-sm font-semibold text-[#73847D] hover:bg-[#F7FAF8]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </PageTransition>
  );
}
