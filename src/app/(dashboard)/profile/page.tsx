"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, ShieldAlert } from "lucide-react";
import { DashboardCard, ProfileCard } from "@/components/ui/Cards";
import { PageTransition } from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { deleteAccountAction, getProfile, updateProfile } from "@/lib/actions";
import { validateFullName } from "@/lib/validation";

type ProfileData = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  currency: string;
  email: string | null;
};

type NotificationPrefs = {
  budgetWarning: boolean;
  weeklySummary: boolean;
};

const PREFS_STORAGE_KEY = "vinsbudget:notification-prefs";

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("IDR");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [deletionConfirm, setDeletionConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    budgetWarning: true,
    weeklySummary: false,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
        window.requestAnimationFrame(() => {
          setPrefs({
            budgetWarning: parsed.budgetWarning ?? true,
            weeklySummary: parsed.weeklySummary ?? false,
          });
        });
      }
    } catch {
      // Abaikan jika storage tidak tersedia
    }

    async function load() {
      try {
        const data = await getProfile();
        setProfile(data);
        setName(data.full_name || "");
        setCurrency(data.currency || "IDR");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat profil.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const togglePref = useCallback((key: keyof NotificationPrefs) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Abaikan error penyimpanan lokal
      }
      return next;
    });
    toast({
      title: "Preferensi tampilan diperbarui",
      description: "Disimpan di perangkat ini.",
      tone: "info",
    });
  }, [toast]);

  const handleSave = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setError("");
      setSavedNotice("");
      const nameCheck = validateFullName(name);
      if (!nameCheck.ok) {
        setError(nameCheck.error);
        return;
      }
      setSaving(true);
      try {
        await updateProfile({ full_name: nameCheck.name, currency });
        setName(nameCheck.name);
        setSavedNotice("Perubahan profil dan mata uang berhasil disimpan.");
        toast({ title: "Profil disimpan", description: `Mata uang aktif: ${currency}` });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan perubahan.");
      } finally {
        setSaving(false);
      }
    },
    [name, currency, router, toast],
  );

  const handleDelete = useCallback(async () => {
    setError("");
    setSavedNotice("");
    setDeleting(true);
    try {
      await deleteAccountAction();
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus akun.");
      setDeletionConfirm(false);
      setDeleting(false);
    }
  }, [router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 pb-20 animate-pulse">
        <div className="h-28 rounded-3xl bg-[#E5EEE9]" />
        <div className="h-64 rounded-3xl bg-white border border-[#E5EEE9]" />
      </div>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-2xl space-y-7 pb-20 lg:pb-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
          Preferensi & Keamanan Akun
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
          Profil & Pengaturan
        </h1>
      </header>

      <ProfileCard
        name={name}
        email={profile?.email ?? null}
        currency={currency}
      />

      <DashboardCard hover={false}>
        <h2 className="text-base font-bold text-[#102D25]">Informasi Akun & Mata Uang</h2>
        <p className="mt-1 text-xs text-[#73847D]">
          Perubahan nama dan mata uang utama langsung tersimpan ke profil Supabase Anda.
        </p>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <label className="block text-sm font-semibold text-[#102D25]">
            Nama lengkap
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
              className="mt-2 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-3 text-sm outline-none transition focus:border-[#0B956D] focus:bg-white"
            />
          </label>

          <label className="block text-sm font-semibold text-[#102D25]">
            Mata uang utama
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-3 text-sm outline-none transition focus:border-[#0B956D] focus:bg-white"
            >
              <option value="IDR">IDR — Rupiah Indonesia</option>
              <option value="USD">USD — Dolar Amerika Serikat</option>
            </select>
          </label>

          {error && (
            <p className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-2.5 text-sm text-[#C64951]">
              {error}
            </p>
          )}

          {savedNotice && (
            <p className="rounded-2xl border border-[#20B486]/35 bg-[#D8F4E8]/65 px-4 py-2.5 text-sm text-[#063B2D]">
              {savedNotice}
            </p>
          )}

          <button
            disabled={saving}
            className="rounded-2xl bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#063B2D] disabled:opacity-60"
          >
            {saving ? "Menyimpan…" : "Simpan perubahan"}
          </button>
        </form>
      </DashboardCard>

      <DashboardCard hover={false}>
        <div className="flex items-center gap-2.5">
          <span className="rounded-xl bg-[#D8F4E8] p-2 text-[#087F5B]">
            <Bell size={16} />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#102D25]">Preferensi Peringatan Lokal</h2>
            <p className="text-xs text-[#73847D]">
              Pengaturan indikator pengingat di browser ini.
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-[#E5EEE9]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-[#102D25]">
                Peringatan anggaran mendekati batas (≥ 80%)
              </p>
              <p className="text-xs text-[#73847D]">
                Tampilkan badge peringatan pada kartu anggaran yang hampir penuh.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.budgetWarning}
              onClick={() => togglePref("budgetWarning")}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                prefs.budgetWarning ? "bg-[#087F5B]" : "bg-[#E5EEE9]"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  prefs.budgetWarning ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-[#102D25]">
                Sorot ringkasan rasio tabungan
              </p>
              <p className="text-xs text-[#73847D]">
                Menampilkan progres target tabungan di halaman utama dashboard.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.weeklySummary}
              onClick={() => togglePref("weeklySummary")}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                prefs.weeklySummary ? "bg-[#087F5B]" : "bg-[#E5EEE9]"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  prefs.weeklySummary ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </DashboardCard>

      <section className="rounded-3xl border border-[#E46F76]/35 bg-[#FDF2F3] p-6">
        <div className="flex items-center gap-2 text-[#C64951]">
          <ShieldAlert size={18} />
          <h2 className="text-base font-bold">Zona Berbahaya</h2>
        </div>
        <p className="mt-2 text-sm text-[#73847D]">
          Menghapus akun Anda akan menghapus semua data transaksi, kategori, anggaran, dan profil
          secara permanen dari Supabase.
        </p>
        {deletionConfirm ? (
          <div className="mt-4 space-y-3 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-[#102D25]">
              Yakin ingin menghapus akun dan seluruh data keuangan? Tindakan ini tidak dapat
              dibatalkan.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-2xl bg-[#E46F76] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? "Menghapus…" : "Ya, hapus akun saya"}
              </button>
              <button
                type="button"
                onClick={() => setDeletionConfirm(false)}
                disabled={deleting}
                className="rounded-2xl border border-[#E5EEE9] px-4 py-2 text-sm font-medium text-[#102D25] transition hover:bg-[#F7FAF8] disabled:opacity-60"
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setError("");
              setSavedNotice("");
              setDeletionConfirm(true);
            }}
            className="mt-4 rounded-2xl bg-[#E46F76] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Hapus Akun Selamanya
          </button>
        )}
      </section>
    </PageTransition>
  );
}
