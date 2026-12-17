"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { formatIDR, formatMonthID } from "@/components/finance-data";
import { LazyThreeDCoins } from "@/components/three/LazyThreeD";
import { BalanceCard, BudgetCard, DashboardCard } from "@/components/ui/Cards";
import {
  AnimatedMoney,
  ModalShell,
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { deleteBudget, upsertBudget } from "@/lib/actions";
import { MAX_MONETARY_AMOUNT, validateCalendarDate } from "@/lib/validation";
import type { Budget, Category, Transaction } from "@/types/database";

type BudgetsClientProps = {
  initialBudgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  currency: string;
  currentMonthKey: string;
};

export default function BudgetsClient({
  initialBudgets,
  categories,
  transactions,
  currency,
  currentMonthKey,
}: BudgetsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [budgets, setBudgets] = useState(initialBudgets);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [monthInput, setMonthInput] = useState(currentMonthKey);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories],
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const monthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.month.startsWith(selectedMonth))
      .map((b) => {
        const cat = categoryMap.get(b.category_id);
        const spent = transactions
          .filter(
            (t) =>
              t.type === "expense" &&
              t.category_id === b.category_id &&
              t.transaction_date.startsWith(selectedMonth),
          )
          .reduce((sum, t) => sum + Number(t.amount), 0);
        const limit = Number(b.amount);
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        return {
          ...b,
          categoryName: cat?.name ?? "Kategori",
          color: cat?.color ?? "#087F5B",
          spent,
          limit,
          remaining: limit - spent,
          pct,
        };
      });
  }, [budgets, selectedMonth, categoryMap, transactions]);

  const summary = useMemo(() => {
    const totalBudget = monthBudgets.reduce((sum, b) => sum + b.limit, 0);
    const totalSpent = monthBudgets.reduce((sum, b) => sum + b.spent, 0);
    const overCount = monthBudgets.filter((b) => b.spent > b.limit).length;
    const nearCount = monthBudgets.filter((b) => b.spent <= b.limit && b.pct >= 80).length;
    return {
      totalBudget,
      totalSpent,
      totalRemaining: totalBudget - totalSpent,
      overCount,
      nearCount,
    };
  }, [monthBudgets]);

  function openNewModal() {
    setEditingBudgetId(null);
    setCategoryId(expenseCategories[0]?.id ?? "");
    setAmount("");
    setMonthInput(selectedMonth);
    setError("");
    setModalOpen(true);
  }

  function openEditModal(budget: Budget) {
    setEditingBudgetId(budget.id);
    setCategoryId(budget.category_id);
    setAmount(String(budget.amount));
    setMonthInput(budget.month.slice(0, 7));
    setError("");
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = Number(amount);
    if (!categoryId) {
      setError("Pilih kategori pengeluaran terlebih dahulu.");
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_MONETARY_AMOUNT) {
      setError("Batas anggaran harus lebih dari 0 dan dalam batas wajar.");
      return;
    }
    const monthIso = `${monthInput}-01`;
    if (!validateCalendarDate(monthIso)) {
      setError("Bulan anggaran tidak valid.");
      return;
    }

    setSaving(true);
    try {
      const saved = await upsertBudget({
        categoryId,
        amount: parsed,
        month: monthIso,
      });
      setBudgets((prev) => {
        const idx = prev.findIndex((b) => b.id === saved.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [saved, ...prev];
      });
      setSelectedMonth(monthInput);
      setModalOpen(false);
      toast({
        title: editingBudgetId ? "Anggaran diperbarui" : "Anggaran disimpan",
        description: `${categoryMap.get(categoryId)?.name ?? "Kategori"} · ${formatMonthID(monthInput)}`,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan anggaran.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteBudget(id);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      setConfirmDeleteId(null);
      toast({ title: "Anggaran dihapus", tone: "info" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus anggaran.");
    }
  }

  return (
    <PageTransition className="space-y-7 pb-20 lg:pb-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            {formatMonthID(selectedMonth)}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Anggaran Bulanan
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Tetapkan batas belanja per kategori agar pengeluaran selalu terkendali.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Pilih bulan anggaran"
            className="rounded-2xl border border-[#E5EEE9] bg-white px-4 py-2.5 text-sm font-semibold text-[#102D25] outline-none focus:border-[#0B956D]"
          />
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D]"
          >
            <Plus size={16} />
            Atur anggaran
          </button>
        </div>
      </header>

      {/* Ringkasan + Ilustrasi 3D Anggaran */}
      <section className="grid gap-5 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2">
          <DashboardCard className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
              Total Anggaran
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#102D25]">
              <AnimatedMoney value={summary.totalBudget} currency={currency} />
            </p>
            <p className="mt-1.5 text-xs text-[#73847D]">
              {monthBudgets.length} pos anggaran aktif
            </p>
          </DashboardCard>

          <DashboardCard className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
              Sudah Terpakai
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#E46F76]">
              <AnimatedMoney value={summary.totalSpent} currency={currency} />
            </p>
            <p className="mt-1.5 text-xs text-[#73847D]">
              {summary.overCount > 0
                ? `${summary.overCount} pos melebihi batas`
                : summary.nearCount > 0
                  ? `${summary.nearCount} pos mendekati batas`
                  : "Semua pos dalam kendali"}
            </p>
          </DashboardCard>

          <div className="sm:col-span-3 lg:col-span-2">
            <BalanceCard
              label="Sisa Anggaran Tersedia"
              amount={Math.abs(summary.totalRemaining)}
              currency={currency}
              tone={summary.totalRemaining >= 0 ? "gold" : "emerald"}
              badge={summary.totalRemaining >= 0 ? "Aman" : "Melebihi Batas"}
              subtitle={
                summary.totalRemaining >= 0
                  ? `Masih tersedia untuk belanja bulan ${formatMonthID(selectedMonth)}`
                  : `Kelebihan pengeluaran sebesar ${formatIDR(Math.abs(summary.totalRemaining), currency)}`
              }
            />
          </div>
        </div>

        <DashboardCard className="flex flex-col justify-between bg-gradient-to-br from-white via-[#F7FAF8] to-[#D8F4E8]/45 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
              Visualisasi Kontrol Anggaran
            </p>
            <p className="mt-0.5 text-xs text-[#73847D]">
              Disiplin anggaran bulanan membangun cadangan aset emas Anda.
            </p>
          </div>
          <div className="mt-3 overflow-hidden rounded-2xl border border-[#E5EEE9] bg-white/75">
            <LazyThreeDCoins className="h-[195px] w-full" />
          </div>
        </DashboardCard>
      </section>

      {error && !modalOpen && (
        <p
          role="alert"
          className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]"
        >
          {error}
        </p>
      )}

      {/* Daftar Anggaran per Kategori */}
      {monthBudgets.length === 0 ? (
        <DashboardCard hover={false} className="border-dashed p-10 text-center">
          <p className="text-base font-bold text-[#102D25]">
            Belum ada anggaran untuk {formatMonthID(selectedMonth)}
          </p>
          <p className="mt-1 text-sm text-[#73847D]">
            {expenseCategories.length === 0
              ? "Buat kategori pengeluaran terlebih dahulu sebelum menetapkan batas anggaran."
              : "Tetapkan batas rupiah untuk tiap pos pengeluaran agar lebih terkendali."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {expenseCategories.length === 0 ? (
              <Link
                href="/categories"
                className="rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Buat kategori dulu
              </Link>
            ) : (
              <button
                type="button"
                onClick={openNewModal}
                className="rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Buat anggaran pertama
              </button>
            )}
          </div>
        </DashboardCard>
      ) : (
        <StaggerGrid className="grid gap-4 md:grid-cols-2">
          {monthBudgets.map((budget) => (
            <StaggerItem key={budget.id}>
              <BudgetCard
                categoryName={budget.categoryName}
                color={budget.color}
                spent={budget.spent}
                limit={budget.limit}
                pct={budget.pct}
                currency={currency}
                confirmingDelete={confirmDeleteId === budget.id}
                onEdit={() => openEditModal(budget)}
                onAskDelete={() => setConfirmDeleteId(budget.id)}
                onConfirmDelete={() => handleDelete(budget.id)}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      {/* Modal Tambah / Edit Anggaran */}
      <ModalShell open={modalOpen} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                Alokasi Kategori
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-[#102D25]">
                {editingBudgetId ? "Ubah batas anggaran" : "Atur anggaran kategori"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup modal"
              className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-[#102D25]">
              Kategori pengeluaran
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={Boolean(editingBudgetId)}
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white disabled:opacity-75"
              >
                {expenseCategories.length === 0 ? (
                  <option value="">Belum ada kategori pengeluaran</option>
                ) : (
                  expenseCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#102D25]">
              Batas anggaran ({currency})
              <input
                required
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500000"
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm tabular-nums outline-none focus:border-[#0B956D] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[#102D25]">
              Bulan
              <input
                required
                type="month"
                value={monthInput}
                onChange={(e) => setMonthInput(e.target.value)}
                disabled={Boolean(editingBudgetId)}
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white disabled:opacity-75"
              />
            </label>

            {error && (
              <p className="rounded-2xl border border-[#E46F76]/30 bg-[#FDF2F3] px-3.5 py-2.5 text-xs text-[#C64951]">
                {error}
              </p>
            )}

            <button
              disabled={saving || expenseCategories.length === 0}
              className="w-full rounded-2xl bg-[#087F5B] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#063B2D] disabled:opacity-60"
            >
              {saving ? "Menyimpan…" : "Simpan anggaran"}
            </button>
          </div>
        </form>
      </ModalShell>
    </PageTransition>
  );
}
