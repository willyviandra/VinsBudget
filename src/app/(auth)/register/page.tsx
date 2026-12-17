"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Eye, EyeOff } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { LazyThreeDWallet } from "@/components/three/LazyThreeD";
import { EMERALD_EASE } from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import { signUpAction } from "@/lib/actions";
import {
  validateEmailSyntax,
  validateFullName,
  validateRegistrationPassword,
} from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [website, setWebsite] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const nameStatus = useMemo(() => {
    if (!name.trim()) return { tone: "idle" as const, message: "Minimal 2 huruf, gunakan nama asli." };
    const check = validateFullName(name);
    if (!check.ok) return { tone: "error" as const, message: check.error };
    return { tone: "valid" as const, message: "Nama valid." };
  }, [name]);

  const emailStatus = useMemo(() => {
    const value = email.trim();
    if (!value) {
      return {
        tone: "idle" as const,
        message: "Gunakan email valid Anda — langsung aktif tanpa verifikasi kotak masuk.",
      };
    }
    const check = validateEmailSyntax(value);
    if (!check.ok) return { tone: "error" as const, message: check.error };
    return {
      tone: "valid" as const,
      message: "Format email valid dan siap digunakan langsung.",
    };
  }, [email]);

  const passwordRules = useMemo(() => {
    return {
      length: password.length >= 8,
      hasLetter: /[a-zA-Z]/.test(password),
      hasNumberOrSymbol: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    };
  }, [password]);

  const passwordStatus = useMemo(() => {
    if (!password) return null;
    return validateRegistrationPassword(password, {
      email: email.trim(),
      fullName: name.trim(),
    });
  }, [password, email, name]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setErrorField(null);

    const nameCheck = validateFullName(name);
    if (!nameCheck.ok) {
      setError(nameCheck.error);
      setErrorField("fullName");
      return;
    }

    const emailCheck = validateEmailSyntax(email);
    if (!emailCheck.ok) {
      setError(emailCheck.error);
      setErrorField("email");
      return;
    }

    const passwordCheck = validateRegistrationPassword(password, {
      email: emailCheck.email,
      fullName: nameCheck.name,
    });
    if (!passwordCheck.ok) {
      setError(passwordCheck.error);
      setErrorField("password");
      return;
    }

    if (confirmPassword !== password) {
      setError("Konfirmasi kata sandi tidak cocok.");
      setErrorField("confirmPassword");
      return;
    }

    setLoading(true);
    try {
      const result = await signUpAction({
        fullName: nameCheck.name,
        email: emailCheck.email,
        password,
        confirmPassword,
        website,
      });

      if (!result.ok) {
        setError(result.error ?? "Gagal membuat akun.");
        setErrorField(result.field ?? null);
        return;
      }

      if (result.hasSession) {
        toast({ title: "Akun siap digunakan", description: "Selamat datang di VinsBudget!" });
        router.replace("/dashboard");
        router.refresh();
      } else {
        setNotice("Akun berhasil dibuat. Silakan masuk dengan email dan kata sandi Anda.");
      }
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
            Mulai Gratis
          </span>
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <LazyThreeDWallet variant="auth" className="h-[270px] w-full" />
          </div>
          <div className="space-y-2.5">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
              Mulai catatan keuangan yang rapi dalam satu menit.
            </h2>
            <p className="text-sm leading-relaxed text-[#D8F4E8]/80">
              Kelompokkan pengeluaran dengan kategori kustom, pasang batas anggaran bulanan, dan
              pantau target tabungan Anda tanpa iklan.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#D8F4E8]/70">
          Gratis · Validasi akun & isolasi Row Level Security
        </p>
      </aside>

      {/* Panel Kanan: Form Daftar Modern */}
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
            Buat Akun Baru
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Daftar ke VinsBudget
          </h1>
          <p className="mt-2 text-sm text-[#73847D]">
            Isi seluruh data dengan benar untuk menyiapkan buku kas pribadi Anda.
          </p>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit} noValidate>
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
              Nama lengkap
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                  setErrorField(null);
                }}
                required
                autoComplete="name"
                className={`mt-2 w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 text-sm outline-none transition focus:bg-white ${
                  errorField === "fullName" || nameStatus.tone === "error"
                    ? "border-[#E46F76] focus:border-[#E46F76]"
                    : "border-[#E5EEE9] focus:border-[#0B956D]"
                }`}
                placeholder="Contoh: Nadia Pratama"
              />
              <p
                className={`mt-1.5 text-xs ${
                  nameStatus.tone === "error"
                    ? "text-[#E46F76]"
                    : nameStatus.tone === "valid"
                      ? "text-[#087F5B]"
                      : "text-[#73847D]"
                }`}
              >
                {nameStatus.message}
              </p>
            </label>

            <label className="block text-sm font-semibold text-[#102D25]">
              Email aktif
              <input
                value={email}
                type="email"
                required
                autoComplete="email"
                className={`mt-2 w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 text-sm outline-none transition focus:bg-white ${
                  errorField === "email" || emailStatus.tone === "error"
                    ? "border-[#E46F76] focus:border-[#E46F76]"
                    : "border-[#E5EEE9] focus:border-[#0B956D]"
                }`}
                placeholder="nama@gmail.com"
                aria-describedby="email-help"
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setErrorField(null);
                  setNotice("");
                }}
              />
              <p
                id="email-help"
                className={`mt-1.5 text-xs ${
                  emailStatus.tone === "error"
                    ? "text-[#E46F76]"
                    : emailStatus.tone === "valid"
                      ? "text-[#087F5B]"
                      : "text-[#73847D]"
                }`}
              >
                {emailStatus.message}
              </p>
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
                  minLength={8}
                  required
                  autoComplete="new-password"
                  className={`w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 pr-11 text-sm outline-none transition focus:bg-white ${
                    errorField === "password" || (passwordStatus && !passwordStatus.ok)
                      ? "border-[#E46F76] focus:border-[#E46F76]"
                      : "border-[#E5EEE9] focus:border-[#0B956D]"
                  }`}
                  placeholder="Minimal 8 karakter (huruf + angka)"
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
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 ${
                    passwordRules.length ? "font-semibold text-[#087F5B]" : "text-[#73847D]"
                  }`}
                >
                  <Check size={12} /> Min. 8 karakter
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    passwordRules.hasLetter ? "font-semibold text-[#087F5B]" : "text-[#73847D]"
                  }`}
                >
                  <Check size={12} /> Mengandung huruf
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    passwordRules.hasNumberOrSymbol
                      ? "font-semibold text-[#087F5B]"
                      : "text-[#73847D]"
                  }`}
                >
                  <Check size={12} /> Angka atau simbol
                </span>
              </div>
              {passwordStatus && !passwordStatus.ok && (
                <p className="mt-1 text-xs text-[#E46F76]">{passwordStatus.error}</p>
              )}
            </label>

            <label className="block text-sm font-semibold text-[#102D25]">
              Konfirmasi kata sandi
              <div className="relative mt-2">
                <input
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setError("");
                    setErrorField(null);
                  }}
                  type={showConfirm ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  className={`w-full rounded-2xl border bg-[#F7FAF8]/70 px-4 py-3 pr-11 text-sm outline-none transition focus:bg-white ${
                    errorField === "confirmPassword" ||
                    (confirmPassword.length > 0 && confirmPassword !== password)
                      ? "border-[#E46F76] focus:border-[#E46F76]"
                      : "border-[#E5EEE9] focus:border-[#0B956D]"
                  }`}
                  placeholder="Ulangi kata sandi"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Sembunyikan konfirmasi sandi" : "Lihat konfirmasi sandi"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#73847D] hover:text-[#102D25]"
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {confirmPassword.length > 0 && confirmPassword !== password && (
                <p className="mt-1.5 text-xs text-[#E46F76]">Konfirmasi kata sandi belum sama.</p>
              )}
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]"
              >
                <p>{error}</p>
                {errorField === "email" && error.toLowerCase().includes("sudah terdaftar") && (
                  <p className="mt-1 text-xs">
                    <Link href="/login" className="font-semibold underline">
                      Masuk dengan email ini →
                    </Link>
                  </p>
                )}
              </div>
            )}

            {notice && (
              <p
                role="status"
                className="rounded-2xl border border-[#20B486]/35 bg-[#D8F4E8]/60 px-4 py-3 text-sm text-[#063B2D]"
              >
                {notice}
              </p>
            )}

            <button
              disabled={loading}
              className="w-full rounded-2xl bg-[#087F5B] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Menyiapkan akun…" : "Daftar Sekarang"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#73847D]">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-semibold text-[#087F5B] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
