"use client";

import { ArrowDownLeft, ArrowUpRight, Eye, Pencil, Trash2 } from "lucide-react";
import { formatDateID, formatIDR } from "@/components/finance-data";
import type { Category, Transaction } from "@/types/database";

export function TransactionTable({
  transactions,
  categoryMap,
  currency,
  confirmDeleteId,
  onInspect,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  transactions: Transaction[];
  categoryMap: Map<string, Category>;
  currency: string;
  confirmDeleteId: string | null;
  onInspect: (tx: Transaction) => void;
  onEdit: (tx: Transaction) => void;
  onAskDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCancelDelete: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#E5EEE9] bg-white emerald-card-shadow">
      <div className="hidden grid-cols-[1.3fr_170px_130px_160px_130px] border-b border-[#E5EEE9] bg-[#F7FAF8] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#73847D] md:grid">
        <span>Transaksi</span>
        <span>Kategori</span>
        <span>Tanggal</span>
        <span className="text-right">Nominal</span>
        <span className="text-right">Aksi</span>
      </div>

      <div className="divide-y divide-[#E5EEE9]">
        {transactions.map((item) => {
          const cat = item.category_id ? categoryMap.get(item.category_id) : null;
          const isIncome = item.type === "income";
          const isConfirming = confirmDeleteId === item.id;

          return (
            <div
              key={item.id}
              className="grid gap-3 px-4 py-4 transition-colors hover:bg-[#F7FAF8]/70 sm:px-6 md:grid-cols-[1.3fr_170px_130px_160px_130px] md:items-center"
            >
              <button
                type="button"
                onClick={() => onInspect(item)}
                className="flex min-w-0 items-center gap-3 text-left"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
                    isIncome
                      ? "bg-[#D8F4E8] text-[#087F5B]"
                      : "bg-[#FDF2F3] text-[#E46F76]"
                  }`}
                >
                  {isIncome ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#102D25]">
                    {item.description}
                  </p>
                  <p className="mt-0.5 text-xs text-[#73847D] md:hidden">
                    {cat?.name ?? "Tanpa kategori"} · {formatDateID(item.transaction_date)}
                  </p>
                </div>
              </button>

              <div className="hidden items-center gap-2 text-xs font-medium text-[#102D25] md:flex">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: cat?.color ?? "#73847D" }}
                />
                <span className="truncate">{cat?.name ?? "Tanpa kategori"}</span>
              </div>

              <span className="hidden text-xs text-[#73847D] md:block">
                {formatDateID(item.transaction_date)}
              </span>

              <div className="flex items-center justify-between md:justify-end">
                <span
                  className={`text-sm font-bold tabular-nums ${
                    isIncome ? "text-[#20A879]" : "text-[#E46F76]"
                  }`}
                >
                  {isIncome ? "+" : "-"}
                  {formatIDR(Number(item.amount), currency)}
                </span>

                <div className="flex items-center gap-1 md:hidden">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(item.id)}
                        className="rounded-lg bg-[#E46F76] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        className="rounded-lg border border-[#E5EEE9] px-2 py-1 text-[11px] text-[#73847D]"
                      >
                        Batal
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onInspect(item)}
                        aria-label="Detail transaksi"
                        className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        aria-label="Ubah transaksi"
                        className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAskDelete(item.id)}
                        aria-label="Hapus transaksi"
                        className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#FDF2F3] hover:text-[#E46F76]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="hidden items-center justify-end gap-1 md:flex">
                {isConfirming ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onConfirmDelete(item.id)}
                      className="rounded-lg bg-[#E46F76] px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      onClick={onCancelDelete}
                      className="rounded-lg border border-[#E5EEE9] px-2 py-1 text-[11px] text-[#73847D]"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onInspect(item)}
                      aria-label="Detail transaksi"
                      className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#087F5B]"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label="Ubah transaksi"
                      className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#102D25]"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskDelete(item.id)}
                      aria-label="Hapus transaksi"
                      className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#FDF2F3] hover:text-[#E46F76]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
