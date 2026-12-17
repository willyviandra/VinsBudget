"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { ModalShell } from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { addTransaction, updateTransaction } from "@/lib/actions";
import {
  MAX_MONETARY_AMOUNT,
  validateCalendarDate,
  validateMeaningfulLabel,
} from "@/lib/validation";
import type { Category, Transaction, TransactionType } from "@/types/database";

export function TransactionModal({
  open,
  onClose,
  categories,
  currency,
  todayIso,
  editingTransaction,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  currency: string;
  todayIso: string;
  editingTransaction?: Transaction | null;
  onSaved: (tx: Transaction, isEdit: boolean) => void;
}) {
  const { toast } = useToast();
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [dateValue, setDateValue] = useState(todayIso);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      setError("");
      if (editingTransaction) {
        setDescription(editingTransaction.description);
        setType(editingTransaction.type);
        setCategoryId(editingTransaction.category_id || "");
        setAmount(String(editingTransaction.amount));
        setDateValue(editingTransaction.transaction_date);
      } else {
        setDescription("");
        setType("expense");
        setCategoryId("");
        setAmount("");
        setDateValue(todayIso);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, editingTransaction, todayIso]);

  const modalCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const descCheck = validateMeaningfulLabel(description, "Deskripsi transaksi", 2, 160);
    if (!descCheck.ok) {
      setError(descCheck.error);
      return;
    }

    const parsedAmount = Number(amount);
    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > MAX_MONETARY_AMOUNT
    ) {
      setError("Masukkan nominal lebih dari 0 dan tidak melebihi batas maksimum.");
      return;
    }

    if (!validateCalendarDate(dateValue)) {
      setError("Tanggal transaksi tidak valid.");
      return;
    }

    setSaving(true);
    try {
      if (editingTransaction) {
        const updated = await updateTransaction(editingTransaction.id, {
          description: descCheck.value,
          type,
          amount: parsedAmount,
          categoryId: categoryId || null,
          transactionDate: dateValue,
        });
        onSaved(updated, true);
        toast({ title: "Transaksi diperbarui", description: descCheck.value });
      } else {
        const created = await addTransaction({
          description: descCheck.value,
          type,
          amount: parsedAmount,
          categoryId: categoryId || null,
          transactionDate: dateValue,
        });
        onSaved(created, false);
        toast({ title: "Transaksi dicatat", description: descCheck.value });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell open={open} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
              Buku Kas Pribadi
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-[#102D25]">
              {editingTransaction ? "Ubah transaksi" : "Catat transaksi baru"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#102D25]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-1">
            {(
              [
                ["expense", "Pengeluaran"],
                ["income", "Pemasukan"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setType(val);
                  setCategoryId("");
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  type === val
                    ? val === "income"
                      ? "bg-[#087F5B] text-white shadow-xs"
                      : "bg-[#063B2D] text-white shadow-xs"
                    : "text-[#73847D] hover:text-[#102D25]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="block text-xs font-semibold text-[#102D25]">
            Deskripsi
            <input
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Belanja dapur, Gaji bulanan"
              className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/60 px-4 py-2.5 text-sm outline-none transition focus:border-[#0B956D] focus:bg-white"
            />
          </label>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="modal-tx-category" className="text-xs font-semibold text-[#102D25]">
                Kategori
              </label>
              <Link
                href="/categories"
                onClick={onClose}
                className="text-[11px] font-semibold text-[#087F5B] hover:underline"
              >
                Kelola kategori
              </Link>
            </div>
            <select
              id="modal-tx-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/60 px-4 py-2.5 text-sm outline-none transition focus:border-[#0B956D] focus:bg-white"
            >
              <option value="">Tanpa kategori</option>
              {modalCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#102D25]">
              Nominal ({currency})
              <input
                required
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/60 px-4 py-2.5 text-sm tabular-nums outline-none transition focus:border-[#0B956D] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[#102D25]">
              Tanggal
              <input
                required
                type="date"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/60 px-4 py-2.5 text-sm outline-none transition focus:border-[#0B956D] focus:bg-white"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-2xl border border-[#E46F76]/30 bg-[#FDF2F3] px-3.5 py-2.5 text-xs text-[#C64951]">
              {error}
            </p>
          )}

          <button
            disabled={saving}
            className="w-full rounded-2xl bg-[#087F5B] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D] disabled:opacity-60"
          >
            {saving
              ? "Menyimpan…"
              : editingTransaction
                ? "Simpan perubahan"
                : "Simpan transaksi"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
