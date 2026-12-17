"use client";

import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message = error.message || "Terjadi kesalahan saat memuat data keuangan.";
  const isSchemaMissing =
    message.includes("PGRST205") ||
    message.includes("42P01") ||
    message.includes("schema.sql");

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-[#E46F76]/35 bg-white p-6 emerald-card-shadow">
      <div className="flex items-start gap-3.5">
        <div className="rounded-2xl bg-[#FDF2F3] p-3 text-[#E46F76]">
          <AlertTriangle size={20} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="text-lg font-bold text-[#102D25]">Gagal memuat halaman</h2>
          <p className="text-sm leading-relaxed text-[#73847D]">{message}</p>

          {isSchemaMissing && (
            <div className="rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-3.5 text-xs leading-relaxed text-[#102D25]">
              Buka dashboard Supabase → <strong>SQL Editor</strong> → salin dan jalankan seluruh isi
              file <code>supabase/schema.sql</code>, lalu klik tombol muat ulang di bawah.
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#063B2D]"
            >
              <RotateCw size={15} />
              Coba lagi
            </button>
            <Link
              href="/login"
              className="rounded-2xl border border-[#E5EEE9] px-4 py-2 text-sm font-semibold text-[#102D25] transition hover:bg-[#F7FAF8]"
            >
              Masuk ulang
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
