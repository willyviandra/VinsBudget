"use client";

import { motion } from "framer-motion";
import { Pencil, PlusCircle, Trash2 } from "lucide-react";
import { formatDateID, formatIDR } from "@/components/finance-data";
import {
  AnimatedMoney,
  AnimatedProgressBar,
  EMERALD_EASE,
} from "@/components/ui/MotionContainers";
import type { SavingsGoalStatus } from "@/types/database";

export function DashboardCard({
  children,
  className = "",
  hover = true,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <motion.article
      whileHover={hover ? { y: -2 } : undefined}
      transition={{ duration: 0.22, ease: EMERALD_EASE }}
      className={`rounded-3xl border border-[#E5EEE9] bg-white p-5 sm:p-6 emerald-card-shadow ${className}`}
    >
      {children}
    </motion.article>
  );
}

export function BalanceCard({
  label,
  amount,
  currency,
  subtitle,
  badge,
  tone = "emerald",
}: {
  label: string;
  amount: number;
  currency: string;
  subtitle?: string;
  badge?: string;
  tone?: "emerald" | "gold";
}) {
  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.24, ease: EMERALD_EASE }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#063B2D] via-[#074A38] to-[#087F5B] p-6 text-white emerald-deep-shadow"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-2xl"
        style={{
          background:
            tone === "gold"
              ? "radial-gradient(circle, rgba(217,184,91,0.34), transparent 70%)"
              : "radial-gradient(circle, rgba(32,180,134,0.34), transparent 70%)",
        }}
      />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-[#D8F4E8]/80">
          {label}
        </p>
        {badge && (
          <span className="rounded-full border border-[#D9B85B]/45 bg-[#D9B85B]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2DF9B]">
            {badge}
          </span>
        )}
      </div>

      <p
        className={`relative z-10 mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl ${
          tone === "gold" ? "text-[#F2DF9B]" : "text-white"
        }`}
      >
        <AnimatedMoney value={amount} currency={currency} />
      </p>

      {subtitle && (
        <p className="relative z-10 mt-2.5 text-xs text-[#D8F4E8]/80">{subtitle}</p>
      )}
    </motion.article>
  );
}

export function BudgetCard({
  categoryName,
  color,
  spent,
  limit,
  pct,
  currency,
  confirmingDelete,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  categoryName: string;
  color: string;
  spent: number;
  limit: number;
  pct: number;
  currency: string;
  confirmingDelete: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const isOver = spent > limit;
  const isNear = !isOver && pct >= 80;
  const remaining = limit - spent;
  const statusText = isOver
    ? "Melebihi batas"
    : isNear
      ? "Mendekati batas"
      : "Dalam kendali";

  return (
    <DashboardCard className="transition-colors hover:border-[#20B486]/45">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="h-3 w-3 rounded-full ring-4 ring-[#F7FAF8]"
              style={{ backgroundColor: color }}
            />
            <h3 className="text-base font-bold text-[#102D25]">{categoryName}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isOver
                  ? "bg-[#FDF2F3] text-[#E46F76]"
                  : isNear
                    ? "bg-[#FDF8E8] text-[#B8922E]"
                    : "bg-[#D8F4E8] text-[#087F5B]"
              }`}
            >
              {statusText}
            </span>
          </div>
          <p className="mt-2 text-sm tabular-nums text-[#73847D]">
            Terpakai{" "}
            <strong className="font-semibold text-[#102D25]">
              {formatIDR(spent, currency)}
            </strong>{" "}
            dari batas {formatIDR(limit, currency)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-xl px-2.5 py-1 text-xs font-bold tabular-nums ${
              isOver
                ? "bg-[#FDF2F3] text-[#E46F76]"
                : "bg-[#F7FAF8] text-[#102D25]"
            }`}
          >
            {pct}%
          </span>
          {confirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onConfirmDelete}
                className="rounded-lg bg-[#E46F76] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Hapus
              </button>
              <button
                type="button"
                onClick={onCancelDelete}
                className="rounded-lg border border-[#E5EEE9] px-2.5 py-1.5 text-xs font-medium text-[#73847D] hover:bg-[#F7FAF8]"
              >
                Batal
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Ubah anggaran ${categoryName}`}
                className="rounded-xl p-2 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#087F5B]"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                onClick={onAskDelete}
                aria-label={`Hapus anggaran ${categoryName}`}
                className="rounded-xl p-2 text-[#73847D] transition hover:bg-[#FDF2F3] hover:text-[#E46F76]"
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      <AnimatedProgressBar
        percent={pct}
        color={isOver ? "#E46F76" : isNear ? "#D9B85B" : "#0B956D"}
        className="mt-4"
      />

      <div className="mt-2.5 flex items-center justify-between text-xs text-[#73847D]">
        <span>{remaining >= 0 ? "Sisa anggaran" : "Kelebihan pakai"}</span>
        <span
          className={`font-semibold tabular-nums ${
            remaining < 0 ? "text-[#E46F76]" : "text-[#087F5B]"
          }`}
        >
          {formatIDR(Math.abs(remaining), currency)}
        </span>
      </div>
    </DashboardCard>
  );
}

export function SavingsCard({
  title,
  currentAmount,
  targetAmount,
  targetDate,
  status,
  currency,
  confirmingDelete,
  onDeposit,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  title: string;
  currentAmount: number;
  targetAmount: number;
  targetDate: string | null;
  status: SavingsGoalStatus;
  currency: string;
  confirmingDelete: boolean;
  onDeposit: () => void;
  onEdit: () => void;
  onAskDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const pct = targetAmount > 0 ? Math.min(Math.round((currentAmount / targetAmount) * 100), 100) : 0;
  const remaining = Math.max(targetAmount - currentAmount, 0);

  const statusMeta: Record<SavingsGoalStatus, { label: string; style: string }> = {
    completed: {
      label: "Tercapai",
      style: "bg-[#D8F4E8] text-[#087F5B]",
    },
    active: {
      label: "Berjalan",
      style: "bg-[#FDF8E8] text-[#B8922E]",
    },
    paused: {
      label: "Dijeda",
      style: "bg-[#F7FAF8] text-[#73847D]",
    },
  };

  return (
    <DashboardCard className="flex flex-col justify-between transition-colors hover:border-[#D9B85B]/60">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta[status].style}`}
            >
              {statusMeta[status].label}
            </span>
            <h3 className="mt-2.5 text-lg font-bold text-[#102D25]">{title}</h3>
            {targetDate && (
              <p className="mt-0.5 text-xs text-[#73847D]">
                Target tanggal: {formatDateID(targetDate)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1">
            {confirmingDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onConfirmDelete}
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
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  aria-label={`Ubah target ${title}`}
                  className="rounded-xl p-2 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#087F5B]"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={onAskDelete}
                  aria-label={`Hapus target ${title}`}
                  className="rounded-xl p-2 text-[#73847D] transition hover:bg-[#FDF2F3] hover:text-[#E46F76]"
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-[#73847D]">Terkumpul</p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[#087F5B]">
              {formatIDR(currentAmount, currency)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#73847D]">Target</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[#102D25]">
              {formatIDR(targetAmount, currency)}
            </p>
          </div>
        </div>

        <AnimatedProgressBar
          percent={pct}
          color={status === "completed" ? "#20A879" : "#D9B85B"}
          className="mt-3.5"
        />

        <div className="mt-2.5 flex items-center justify-between text-xs text-[#73847D]">
          <span>Progres {pct}%</span>
          <span className="tabular-nums">
            {remaining === 0
              ? "Target terpenuhi"
              : `Sisa ${formatIDR(remaining, currency)}`}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onDeposit}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] px-4 py-2.5 text-xs font-semibold text-[#063B2D] transition hover:border-[#20B486] hover:bg-[#D8F4E8]"
      >
        <PlusCircle size={15} className="text-[#087F5B]" />
        Tambah setoran tabungan
      </button>
    </DashboardCard>
  );
}

export function ProfileCard({
  name,
  email,
  currency,
}: {
  name: string;
  email: string | null;
  currency: string;
}) {
  const initials = (name || email || "V")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#063B2D] to-[#087F5B] p-6 text-white emerald-deep-shadow">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#D9B85B]/45 bg-[#063B2D] text-lg font-bold text-[#F2DF9B] shadow-inner">
          {initials}
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-white">
            {name.trim() || "Pengguna VinsBudget"}
          </h2>
          <p className="mt-0.5 truncate text-xs text-[#D8F4E8]/85">
            {email || "Akun pribadi"}
          </p>
        </div>
      </div>
      <span className="rounded-full border border-[#D9B85B]/40 bg-[#D9B85B]/15 px-3 py-1 text-xs font-semibold text-[#F2DF9B]">
        Mata uang: {currency}
      </span>
    </div>
  );
}
