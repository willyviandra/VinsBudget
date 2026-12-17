"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { LazyThreeDWallet } from "@/components/three/LazyThreeD";
import { EMERALD_EASE } from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { signInAction } from "@/lib/actions";
import { validateEmailSyntax } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const emailFeedback = useMemo(() => {
    const trimmed = email.trim();
    if (!trimmed) return null;
    return validateEmailSyntax(trimmed);
  }, [email]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setErrorField(null);

    const emailCheck = validateEmailSyntax(email);
    if (!emailCheck.ok) {
      setError(emailCheck.error);
      setErrorField("email");
      return;
    }

    if (!password || password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      setErrorField("password");
      return;
    }

    setLoading(true);
    try {
      const result = await signInAction({ email: emailCheck.email, password, website });
      if (!result.ok) {
        setError(result.error ?? "Gagal masuk ke akun.");
        setErrorField(result.field ?? null);
        return;
      }
      toast({ title: "Berhasil masuk", description: "Mengalihkan ke ringkasan keuangan…" });
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#F7FAF8] text-[#102D25] lg:grid-cols-[0.95fr_1.05fr]">
      {/* Panel Kiri: Deep Emerald + 3D Wallet Illustration */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#063B2D] via-[#074B39] to-[#087F5B] p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#20B486]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#D9B85B]/15 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/">
            <BrandLogo tone="dark" />
          </Link>
          <span className="rounded-full border border-[#D9B85B]/35 bg-[#D9B85B]/10 px-3 py-1 text-[11px] font-semibold text-[#F2DF9B]">
            Emerald 3D Finance
          </span>
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <LazyThreeDWallet variant="auth" className="h-[270px] w-full" />
          </div>
          <div className="space-y-2.5">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
              Setiap rupiah yang tercatat memberi ruang napas lebih lega.
            </h2>
            <p className="text-sm leading-relaxed text-[#D8F4E8]/80">
              Pantau saldo bersih, batas anggaran bulanan, dan progres tabungan Anda dalam satu
              ekosistem yang aman.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#D8F4E8]/70">
          VinsBudget · Autentikasi Supabase & Row Level Security
        </p>
      </aside>

      {/* Panel Kanan: Form Login Modern */}
      <section className="flex flex-col justify-center px-5 py-10 sm:px-12 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EMERALD_EASE }}
          className="mx-auto w-full max-w-md rounded-3xl border border-[#E5EEE9] bg-white p-6 shadow-[0_24px_60px_-28px_rgba(6,59,45,0.2)] sm:p-8"
        >
          <Link href="/" className="mb-6 inline-flex lg:hidden">
            <BrandLogo size="sm" />
          </Link>

          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            Selamat datang kembali
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Masuk ke akun Anda
          </h1>
          <p className="mt-2 text-sm text-[#73847D]">
            Masukkan email yang sudah terdaftar dan kata sandi Anda.
          </p>

          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="sr-only" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            <label className="block text-sm font-semibold text-[#102D25]">
              Email terdaftar
              <input
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setErrorField(null);
                }}
                type="email"
                required
                autoComplete="email"
                className={`mt-2 w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 text-sm outline-none transition focus:bg-white ${
                  errorField === "email"
                    ? "border-[#E46F76] focus:border-[#E46F76]"
                    : "border-[#E5EEE9] focus:border-[#0B956D]"
                }`}
                placeholder="nama@gmail.com"
              />
              {emailFeedback && !emailFeedback.ok && (
                <p className="mt-1.5 text-xs text-[#E46F76]">{emailFeedback.error}</p>
              )}
            </label>

            <label className="block text-sm font-semibold text-[#102D25]">
              Kata sandi
              <div className="relative mt-2">
                <input
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                    setErrorField(null);
                  }}
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className={`w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 pr-11 text-sm outline-none transition focus:bg-white ${
                    errorField === "password"
                      ? "border-[#E46F76] focus:border-[#E46F76]"
                      : "border-[#E5EEE9] focus:border-[#0B956D]"
                  }`}
                  placeholder="Masukkan kata sandi"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#73847D] hover:text-[#102D25]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]"
              >
                <p>{error}</p>
                {errorField === "email" && error.toLowerCase().includes("tidak ditemukan") && (
                  <p className="mt-1 text-xs">
                    Belum punya akun?{" "}
                    <Link href="/register" className="font-semibold underline">
                      Daftar dengan email ini
                    </Link>
                  </p>
                )}
              </div>
            )}

            <button
              disabled={loading}
              className="w-full rounded-2xl bg-[#087F5B] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Memverifikasi akun…" : "Masuk ke Dashboard"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#73847D]">
            Belum punya akun?{" "}
            <Link href="/register" className="font-semibold text-[#087F5B] hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
