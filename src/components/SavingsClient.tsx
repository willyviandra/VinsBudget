"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { formatIDR } from "@/components/finance-data";
import { LazyThreeDSavings } from "@/components/three/LazyThreeD";
import { BalanceCard, DashboardCard, SavingsCard } from "@/components/ui/Cards";
import {
  AnimatedMoney,
  ModalShell,
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import {
  addSavingsDeposit,
  addSavingsGoal,
  deleteSavingsGoal,
  updateSavingsGoal,
} from "@/lib/actions";
import {
  MAX_MONETARY_AMOUNT,
  validateCalendarDate,
  validateMeaningfulLabel,
} from "@/lib/validation";
import type { SavingsGoal, SavingsGoalStatus } from "@/types/database";

export default function SavingsClient({
  initialGoals,
  currency,
  todayIso,
}: {
  initialGoals: SavingsGoal[];
  tableReady?: boolean;
  currency: string;
  todayIso: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [goals, setGoals] = useState(initialGoals);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("0");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState<SavingsGoalStatus>("active");

  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const summary = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount), 0);
    const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
    const totalRemaining = Math.max(totalTarget - totalSaved, 0);
    const overallPct =
      totalTarget > 0 ? Math.min(Math.round((totalSaved / totalTarget) * 100), 100) : 0;
    const completedCount = goals.filter((g) => g.status === "completed").length;
    return { totalSaved, totalTarget, totalRemaining, overallPct, completedCount };
  }, [goals]);

  function openCreate() {
    setEditingGoal(null);
    setTitle("");
    setTargetAmount("");
    setCurrentAmount("0");
    setTargetDate("");
    setStatus("active");
    setError("");
    setGoalModalOpen(true);
  }

  function openEdit(goal: SavingsGoal) {
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetAmount(String(goal.target_amount));
    setCurrentAmount(String(goal.current_amount));
    setTargetDate(goal.target_date ?? "");
    setStatus(goal.status);
    setError("");
    setGoalModalOpen(true);
  }

  async function handleSaveGoal(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const titleCheck = validateMeaningfulLabel(title, "Nama target tabungan", 2, 80);
    if (!titleCheck.ok) {
      setError(titleCheck.error);
      return;
    }

    const parsedTarget = Number(targetAmount);
    const parsedCurrent = Number(currentAmount || "0");
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0 || parsedTarget > MAX_MONETARY_AMOUNT) {
      setError("Target nominal harus lebih dari 0.");
      return;
    }
    if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0 || parsedCurrent > MAX_MONETARY_AMOUNT) {
      setError("Jumlah terkumpul tidak valid.");
      return;
    }
    if (targetDate && !validateCalendarDate(targetDate)) {
      setError("Tanggal target tidak valid.");
      return;
    }

    setSaving(true);
    try {
      if (editingGoal) {
        const updated = await updateSavingsGoal(editingGoal.id, {
          title: titleCheck.value,
          targetAmount: parsedTarget,
          currentAmount: parsedCurrent,
          targetDate: targetDate || null,
          status,
        });
        setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
        toast({ title: "Target tabungan diperbarui", description: updated.title });
      } else {
        const created = await addSavingsGoal({
          title: titleCheck.value,
          targetAmount: parsedTarget,
          currentAmount: parsedCurrent,
          targetDate: targetDate || null,
          status,
        });
        setGoals((prev) => [created, ...prev]);
        toast({ title: "Target tabungan dibuat", description: created.title });
      }
      setGoalModalOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan target tabungan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDepositSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!depositGoal) return;
    setError("");

    const parsed = Number(depositAmount);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_MONETARY_AMOUNT) {
      setError("Masukkan nominal setoran lebih dari 0.");
      return;
    }

    setSaving(true);
    try {
      const updated = await addSavingsDeposit(depositGoal.id, parsed);
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      setDepositGoal(null);
      setDepositAmount("");
      toast({
        title: "Setoran ditambahkan",
        description: `+${formatIDR(parsed, currency)} ke ${updated.title}`,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah setoran.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteSavingsGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      setConfirmDeleteId(null);
      toast({ title: "Target tabungan dihapus", tone: "info" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus target tabungan.");
    }
  }

  return (
    <PageTransition className="space-y-7 pb-20 lg:pb-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            Brankas Tujuan Finansial
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Target Tabungan
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Wujudkan dana darurat dan impian finansial Anda dengan pantauan progres yang nyata.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex w-fit items-center gap-2 rounded-2xl bg-[#087F5B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D]"
        >
          <Plus size={16} />
          Tambah target
        </button>
      </header>

      {/* Ringkasan & Ilustrasi Celengan 3D */}
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.95fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <BalanceCard
              label="Total Dana Terkumpul"
              amount={summary.totalSaved}
              currency={currency}
              tone="gold"
              badge={`${summary.overallPct}% Tercapai`}
              subtitle={
                goals.length > 0
                  ? `${summary.completedCount} dari ${goals.length} target telah terpenuhi`
                  : "Mulai buat target tabungan pertama Anda"
              }
            />
          </div>

          <DashboardCard className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
              Total Target
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#102D25]">
              <AnimatedMoney value={summary.totalTarget} currency={currency} />
            </p>
          </DashboardCard>

          <DashboardCard className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#73847D]">
              Sisa Menuju Target
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#087F5B]">
              <AnimatedMoney value={summary.totalRemaining} currency={currency} />
            </p>
          </DashboardCard>
        </div>

        {/* Celengan 3D Interaktif */}
        <DashboardCard className="flex flex-col justify-between bg-gradient-to-br from-white via-[#F7FAF8] to-[#FDF8E8]/45 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                Celengan Emerald 3D
              </p>
              <p className="mt-0.5 text-xs text-[#73847D]">
                Tumpukan koin emas bertambah mengikuti progres tabungan Anda
              </p>
            </div>
            <span className="rounded-full bg-[#FDF8E8] px-3 py-1 text-xs font-bold tabular-nums text-[#B8922E]">
              {summary.overallPct}%
            </span>
          </div>
          <div className="mt-3 overflow-hidden rounded-2xl border border-[#E5EEE9] bg-white/80">
            <LazyThreeDSavings
              progressPct={summary.overallPct}
              className="h-[240px] w-full sm:h-[260px]"
            />
          </div>
        </DashboardCard>
      </section>

      {error && !goalModalOpen && !depositGoal && (
        <p
          role="alert"
          className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]"
        >
          {error}
        </p>
      )}

      {/* Daftar Kartu Target Tabungan */}
      {goals.length === 0 ? (
        <DashboardCard hover={false} className="border-dashed p-10 text-center">
          <p className="text-base font-bold text-[#102D25]">Belum ada target tabungan</p>
          <p className="mt-1 text-sm text-[#73847D]">
            Buat target seperti Dana Darurat, Liburan, atau Pembelian Aset.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Buat target pertama
          </button>
        </DashboardCard>
      ) : (
        <StaggerGrid className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => (
            <StaggerItem key={goal.id}>
              <SavingsCard
                title={goal.title}
                currentAmount={Number(goal.current_amount)}
                targetAmount={Number(goal.target_amount)}
                targetDate={goal.target_date}
                status={goal.status}
                currency={currency}
                confirmingDelete={confirmDeleteId === goal.id}
                onDeposit={() => {
                  setError("");
                  setDepositAmount("");
                  setDepositGoal(goal);
                }}
                onEdit={() => openEdit(goal)}
                onAskDelete={() => setConfirmDeleteId(goal.id)}
                onConfirmDelete={() => handleDelete(goal.id)}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      {/* Modal Tambah / Edit Target Tabungan */}
      <ModalShell open={goalModalOpen} onClose={() => setGoalModalOpen(false)}>
        <form onSubmit={handleSaveGoal}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                Target Tabungan
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-[#102D25]">
                {editingGoal ? "Ubah target tabungan" : "Buat target tabungan baru"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              aria-label="Tutup modal"
              className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-[#102D25]">
              Nama target
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Dana Darurat, Laptop Kerja"
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#102D25]">
                Nominal target ({currency})
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="10000000"
                  className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm tabular-nums outline-none focus:border-[#0B956D] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold text-[#102D25]">
                Sudah terkumpul ({currency})
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  placeholder="0"
                  className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm tabular-nums outline-none focus:border-[#0B956D] focus:bg-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#102D25]">
                Target tanggal (opsional)
                <input
                  type="date"
                  min={todayIso}
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold text-[#102D25]">
                Status target
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SavingsGoalStatus)}
                  className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white"
                >
                  <option value="active">Berjalan</option>
                  <option value="completed">Tercapai</option>
                  <option value="paused">Dijeda</option>
                </select>
              </label>
            </div>

            {error && (
              <p className="rounded-2xl border border-[#E46F76]/30 bg-[#FDF2F3] px-3.5 py-2.5 text-xs text-[#C64951]">
                {error}
              </p>
            )}

            <button
              disabled={saving}
              className="w-full rounded-2xl bg-[#087F5B] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#063B2D] disabled:opacity-60"
            >
              {saving ? "Menyimpan…" : editingGoal ? "Simpan perubahan" : "Buat target"}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Modal Tambah Setoran */}
      <ModalShell open={Boolean(depositGoal)} onClose={() => setDepositGoal(null)}>
        {depositGoal && (
          <form onSubmit={handleDepositSubmit}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B8922E]">
                  Setoran Dana
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-[#102D25]">
                  {depositGoal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDepositGoal(null)}
                aria-label="Tutup modal setoran"
                className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-4 text-xs">
              <p className="text-[#73847D]">
                Terkumpul saat ini:{" "}
                <strong className="text-[#087F5B]">
                  {formatIDR(Number(depositGoal.current_amount), currency)}
                </strong>{" "}
                dari {formatIDR(Number(depositGoal.target_amount), currency)}
              </p>
            </div>

            <label className="mt-4 block text-xs font-semibold text-[#102D25]">
              Nominal setoran ({currency})
              <input
                required
                type="number"
                min="1"
                step="1"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="250000"
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm tabular-nums outline-none focus:border-[#0B956D] focus:bg-white"
              />
            </label>

            {error && (
              <p className="mt-3 rounded-2xl border border-[#E46F76]/30 bg-[#FDF2F3] px-3.5 py-2.5 text-xs text-[#C64951]">
                {error}
              </p>
            )}

            <button
              disabled={saving}
              className="mt-5 w-full rounded-2xl bg-[#087F5B] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#063B2D] disabled:opacity-60"
            >
              {saving ? "Menambahkan…" : "Tambahkan setoran"}
            </button>
          </form>
        )}
      </ModalShell>
    </PageTransition>
  );
}
