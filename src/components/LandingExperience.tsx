"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  PiggyBank,
  ShieldCheck,
  SlidersHorizontal,
  WalletCards,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { formatIDR } from "@/components/finance-data";
import { LazyThreeDWallet } from "@/components/three/LazyThreeD";
import {
  AnimatedMoney,
  AnimatedProgressBar,
  EMERALD_EASE,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionContainers";

type PreviewTab = "ledger" | "budget" | "savings";
type PresetMode = "hemat" | "seimbang" | "agresif";

const PRESETS: Record<
  PresetMode,
  { label: string; needs: number; wants: number; saving: number; note: string }
> = {
  hemat: {
    label: "Hemat Terukur",
    needs: 45,
    wants: 15,
    saving: 40,
    note: "Menekan pos gaya hidup agar dana darurat dan target tabungan cepat terkumpul.",
  },
  seimbang: {
    label: "Seimbang",
    needs: 50,
    wants: 30,
    saving: 20,
    note: "Proporsi klasik untuk memenuhi kebutuhan rutin sekaligus menyisihkan aset.",
  },
  agresif: {
    label: "Fokus Tabungan",
    needs: 40,
    wants: 10,
    saving: 50,
    note: "Separuh pemasukan langsung diamankan ke rekening tujuan di awal bulan.",
  },
};

const INITIAL_DEMO_ROWS = [
  {
    id: 1,
    title: "Gaji Utama",
    category: "Pemasukan",
    amount: 12000000,
    type: "income" as const,
    date: "01 Des",
  },
  {
    id: 2,
    title: "Sewa & Utilitas Rumah",
    category: "Tagihan & Rumah",
    amount: 3400000,
    type: "expense" as const,
    date: "03 Des",
  },
  {
    id: 3,
    title: "Belanja Bahan Dapur",
    category: "Makanan & Minuman",
    amount: 725000,
    type: "expense" as const,
    date: "06 Des",
  },
  {
    id: 4,
    title: "Proyek Desain Produk",
    category: "Proyek Lepas",
    amount: 2600000,
    type: "income" as const,
    date: "09 Des",
  },
];

export default function LandingExperience() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("ledger");
  const [demoRows, setDemoRows] = useState(INITIAL_DEMO_ROWS);
  const [quickTitle, setQuickTitle] = useState("Kopi & Makan Siang");
  const [quickAmount, setQuickAmount] = useState("65000");
  const [quickError, setQuickError] = useState("");

  const [incomeInput, setIncomeInput] = useState(12000000);
  const [preset, setPreset] = useState<PresetMode>("seimbang");

  const heroStats = useMemo(() => {
    const totalIncome = demoRows
      .filter((row) => row.type === "income")
      .reduce((acc, row) => acc + row.amount, 0);
    const totalExpense = demoRows
      .filter((row) => row.type === "expense")
      .reduce((acc, row) => acc + row.amount, 0);
    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    };
  }, [demoRows]);

  function handleQuickDemoAdd(event: React.FormEvent) {
    event.preventDefault();
    setQuickError("");
    const cleanTitle = quickTitle.trim();
    const numeric = Number(quickAmount);
    if (cleanTitle.length < 2) {
      setQuickError("Isi deskripsi minimal 2 huruf.");
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setQuickError("Nominal harus lebih dari 0.");
      return;
    }

    setDemoRows((prev) => [
      {
        id: Date.now(),
        title: cleanTitle,
        category: "Makanan & Minuman",
        amount: numeric,
        type: "expense",
        date: "Hari ini",
      },
      ...prev.slice(0, 4),
    ]);
    setQuickTitle("");
    setQuickAmount("");
  }

  const activePreset = PRESETS[preset];
  const needsAmount = Math.round((incomeInput * activePreset.needs) / 100);
  const wantsAmount = Math.round((incomeInput * activePreset.wants) / 100);
  const savingAmount = incomeInput - needsAmount - wantsAmount;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#F7FAF8] text-[#102D25]">
      {/* Latar aksen soft emerald & gold */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 85% 12%, rgba(216,244,232,0.75), transparent 42%), radial-gradient(circle at 10% 35%, rgba(242,223,155,0.22), transparent 36%)",
        }}
      />

      {/* 1-4. Navbar Modern */}
      <header className="sticky top-0 z-40 border-b border-[#E5EEE9] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <Link href="/" className="flex shrink-0 items-center">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#73847D] md:flex">
            <a href="#fitur" className="transition hover:text-[#087F5B]">
              Fitur Unggulan
            </a>
            <a href="#pratinjau" className="transition hover:text-[#087F5B]">
              Preview Dashboard
            </a>
            <a href="#simulasi" className="transition hover:text-[#087F5B]">
              Simulasi Gaji
            </a>
            <a href="#keunggulan" className="transition hover:text-[#087F5B]">
              Keunggulan
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#102D25] transition hover:bg-[#D8F4E8]/60 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#087F5B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#063B2D] sm:text-sm"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
      </header>

      {/* 5-9. Hero Section + Dompet & Koin Emas 3D */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-16 lg:px-12 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EMERALD_EASE }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5EEE9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#087F5B] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#20B486]" />
              Emerald 3D Personal Finance
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#102D25] sm:text-5xl lg:text-[3.55rem]">
              Kelola Keuanganmu,{" "}
              <span className="text-[#087F5B]">Bangun Masa Depanmu.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#73847D] sm:text-lg">
              Pantau pemasukan, kendalikan pengeluaran, dan capai tujuan finansial dengan
              pengalaman pengelolaan keuangan yang lebih mudah, cerdas, dan terorganisir.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="group inline-flex items-center gap-2 rounded-2xl bg-[#087F5B] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(8,127,91,0.55)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#063B2D]"
              >
                Mulai Kelola Keuangan
                <ArrowUpRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
              <a
                href="#pratinjau"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#E5EEE9] bg-white px-5 py-3.5 text-sm font-semibold text-[#102D25] transition hover:border-[#20B486] hover:bg-[#D8F4E8]/35"
              >
                Lihat Preview Dashboard
              </a>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-[#E5EEE9] pt-6">
              <div>
                <dt className="text-xs text-[#73847D]">Mata Uang</dt>
                <dd className="mt-1 text-sm font-bold text-[#102D25] sm:text-base">
                  IDR & USD
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#73847D]">Keamanan Data</dt>
                <dd className="mt-1 text-sm font-bold text-[#087F5B] sm:text-base">
                  Supabase RLS
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#73847D]">Biaya Akses</dt>
                <dd className="mt-1 text-sm font-bold text-[#B8922E] sm:text-base">
                  Gratis Penuh
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Interactive 3D Wallet & Gold Coins Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: EMERALD_EASE }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2rem] border border-[#E5EEE9] bg-gradient-to-br from-white via-[#F7FAF8] to-[#D8F4E8]/55 p-3 shadow-[0_28px_70px_-28px_rgba(6,59,45,0.28)] sm:p-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#F2DF9B]/35 blur-3xl"
              />
              <LazyThreeDWallet
                variant="hero"
                className="h-[310px] w-full sm:h-[400px]"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5EEE9] bg-white/90 px-4 py-3 backdrop-blur-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#73847D]">
                    Ilustrasi Interaktif 3D
                  </p>
                  <p className="text-xs font-medium text-[#102D25]">
                    Arahkan kursor untuk menggerakkan dompet emerald & koin emas
                  </p>
                </div>
                <span className="rounded-full bg-[#FDF8E8] px-3 py-1 text-xs font-bold text-[#B8922E]">
                  WebGL 3D
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 10. Fitur Unggulan */}
      <section
        id="fitur"
        className="relative z-10 border-y border-[#E5EEE9] bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                Fitur Unggulan VinsBudget
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#102D25] sm:text-4xl">
                Dirancang untuk kendali penuh atas setiap rupiah Anda.
              </h2>
            </div>
          </ScrollReveal>

          <StaggerGrid className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: WalletCards,
                title: "Pencatatan Rapi",
                desc: "Catat pemasukan dan pengeluaran lengkap dengan kategori buatan Anda sendiri serta filter tanggal cepat.",
                tone: "bg-[#D8F4E8] text-[#087F5B]",
              },
              {
                icon: SlidersHorizontal,
                title: "Kontrol Anggaran",
                desc: "Pasang batas belanja bulanan per kategori dan pantau pemakaiannya sebelum anggaran terlampaui.",
                tone: "bg-[#FDF8E8] text-[#B8922E]",
              },
              {
                icon: PiggyBank,
                title: "Target Tabungan",
                desc: "Tetapkan target dana darurat atau tujuan finansial lengkap dengan progres setoran dan tanggal target.",
                tone: "bg-[#D8F4E8] text-[#063B2D]",
              },
              {
                icon: BarChart3,
                title: "Laporan Arus Kas",
                desc: "Analisis perbandingan mingguan, bulanan, tahunan, serta unduh ringkasan transaksi ke CSV.",
                tone: "bg-[#FDF8E8] text-[#B8922E]",
              },
            ].map(({ icon: Icon, title, desc, tone }) => (
              <StaggerItem key={title}>
                <article className="h-full rounded-3xl border border-[#E5EEE9] bg-[#F7FAF8]/70 p-6 transition duration-200 hover:-translate-y-1 hover:border-[#20B486]/50 hover:bg-white emerald-card-shadow">
                  <span className={`inline-flex rounded-2xl p-3 ${tone}`}>
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#102D25]">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#73847D]">{desc}</p>
                </article>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 11. Preview Dashboard Interaktif */}
      <section id="pratinjau" className="relative z-10 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                  Preview Dashboard Interaktif
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#102D25] sm:text-4xl">
                  Coba langsung alur pencatatan sebelum mendaftar.
                </h2>
              </div>
              <Link
                href="/register"
                className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#087F5B] hover:underline"
              >
                Buka akun pribadi Anda
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <div className="mt-8 rounded-[2rem] border border-[#E5EEE9] bg-white p-5 shadow-[0_26px_65px_-28px_rgba(6,59,45,0.22)] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5EEE9] pb-5">
                <div>
                  <p className="text-xs font-medium text-[#73847D]">
                    Saldo Simulasi Buku Kas
                  </p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
                    <AnimatedMoney value={heroStats.balance} />
                  </p>
                </div>

                <div className="flex rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] p-1 text-xs font-semibold">
                  {(
                    [
                      ["ledger", "Buku Kas"],
                      ["budget", "Anggaran"],
                      ["savings", "Target Tabungan"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`rounded-xl px-3.5 py-2 transition ${
                        activeTab === key
                          ? "bg-[#063B2D] text-white shadow-xs"
                          : "text-[#73847D] hover:text-[#102D25]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === "ledger" && (
                <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                  <form
                    onSubmit={handleQuickDemoAdd}
                    className="rounded-3xl border border-[#E5EEE9] bg-[#F7FAF8] p-5 space-y-4"
                  >
                    <p className="text-sm font-bold text-[#102D25]">
                      Simulasi Catat Pengeluaran Cepat
                    </p>
                    <input
                      value={quickTitle}
                      onChange={(e) => {
                        setQuickTitle(e.target.value);
                        setQuickError("");
                      }}
                      placeholder="Contoh: Belanja mingguan"
                      className="w-full rounded-2xl border border-[#E5EEE9] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0B956D]"
                    />
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      value={quickAmount}
                      onChange={(e) => {
                        setQuickAmount(e.target.value);
                        setQuickError("");
                      }}
                      placeholder="Nominal (IDR)"
                      className="w-full rounded-2xl border border-[#E5EEE9] bg-white px-4 py-2.5 text-sm tabular-nums outline-none focus:border-[#0B956D]"
                    />
                    {quickError && <p className="text-xs text-[#E46F76]">{quickError}</p>}
                    <button
                      type="submit"
                      className="w-full rounded-2xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#063B2D]"
                    >
                      Tambahkan ke pratinjau
                    </button>
                  </form>

                  <div className="divide-y divide-[#E5EEE9]">
                    {demoRows.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#102D25]">
                            {row.title}
                          </p>
                          <p className="text-xs text-[#73847D]">
                            {row.category} · {row.date}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-bold tabular-nums ${
                            row.type === "income" ? "text-[#20A879]" : "text-[#E46F76]"
                          }`}
                        >
                          {row.type === "income" ? "+" : "-"}
                          {formatIDR(row.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "budget" && (
                <div className="mt-6 space-y-5">
                  {[
                    { name: "Tagihan & Rumah", spent: 3400000, limit: 3800000, color: "#087F5B" },
                    { name: "Makanan & Minuman", spent: 1650000, limit: 2200000, color: "#20B486" },
                    { name: "Transportasi", spent: 680000, limit: 800000, color: "#D9B85B" },
                  ].map((item) => {
                    const pct = Math.min(Math.round((item.spent / item.limit) * 100), 100);
                    return (
                      <div key={item.name} className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-[#102D25]">{item.name}</span>
                          <span className="tabular-nums text-[#73847D]">
                            {formatIDR(item.spent)} / {formatIDR(item.limit)} ({pct}%)
                          </span>
                        </div>
                        <AnimatedProgressBar percent={pct} color={item.color} />
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "savings" && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-[#E5EEE9] bg-[#F7FAF8] p-5">
                    <span className="rounded-full bg-[#D8F4E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#087F5B]">
                      Berjalan
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-[#102D25]">Dana Darurat 6 Bulan</h3>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#087F5B]">
                      {formatIDR(18500000)}
                    </p>
                    <AnimatedProgressBar percent={62} color="#D9B85B" className="mt-4" />
                    <p className="mt-2 text-xs text-[#73847D]">62% dari target {formatIDR(30000000)}</p>
                  </div>
                  <div className="rounded-3xl border border-[#E5EEE9] bg-[#063B2D] p-5 text-white">
                    <span className="rounded-full bg-[#D9B85B]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2DF9B]">
                      Prioritas Emas
                    </span>
                    <h3 className="mt-3 text-lg font-bold">Tabungan Pendidikan / Aset</h3>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#F2DF9B]">
                      {formatIDR(12000000)}
                    </p>
                    <AnimatedProgressBar percent={80} color="#20B486" className="mt-4" />
                    <p className="mt-2 text-xs text-[#D8F4E8]/80">80% dari target {formatIDR(15000000)}</p>
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Simulasi Pembagian Gaji */}
      <section
        id="simulasi"
        className="relative z-10 border-t border-[#E5EEE9] bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <ScrollReveal>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                  Simulasi Alokasi Bulanan
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#102D25] sm:text-4xl">
                  Rencanakan batas anggaran sebelum bulan dimulai.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#73847D] sm:text-base">
                  Atur perkiraan pemasukan bulanan Anda dan bandingkan proporsi kebutuhan,
                  keinginan, serta tabungan secara langsung.
                </p>

                <div className="mt-7 space-y-6">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <label htmlFor="landing-income" className="text-sm font-semibold">
                        Pemasukan Bulanan
                      </label>
                      <span className="text-xl font-extrabold text-[#087F5B]">
                        <AnimatedMoney value={incomeInput} />
                      </span>
                    </div>
                    <input
                      id="landing-income"
                      type="range"
                      min={3000000}
                      max={50000000}
                      step={500000}
                      value={incomeInput}
                      onChange={(e) => setIncomeInput(Number(e.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-[#D8F4E8] accent-[#087F5B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(Object.keys(PRESETS) as PresetMode[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPreset(key)}
                        className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          preset === key
                            ? "border-[#063B2D] bg-[#063B2D] text-white"
                            : "border-[#E5EEE9] bg-[#F7FAF8] text-[#102D25] hover:border-[#20B486]"
                        }`}
                      >
                        {PRESETS[key].label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-[#73847D]">{activePreset.note}</p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <div className="rounded-3xl border border-[#E5EEE9] bg-[#F7FAF8] p-6 sm:p-8">
                <p className="text-sm font-bold text-[#102D25]">Distribusi Ideal</p>
                <div className="mt-4 flex h-3.5 overflow-hidden rounded-full bg-[#E5EEE9]">
                  <div
                    className="bg-[#063B2D] transition-all duration-300"
                    style={{ width: `${activePreset.needs}%` }}
                  />
                  <div
                    className="bg-[#D9B85B] transition-all duration-300"
                    style={{ width: `${activePreset.wants}%` }}
                  />
                  <div
                    className="bg-[#20B486] transition-all duration-300"
                    style={{ width: `${activePreset.saving}%` }}
                  />
                </div>

                <div className="mt-6 space-y-3.5">
                  <div className="flex items-center justify-between rounded-2xl border border-[#E5EEE9] bg-white p-4">
                    <div>
                      <p className="text-sm font-bold text-[#102D25]">
                        Kebutuhan Pokok ({activePreset.needs}%)
                      </p>
                      <p className="text-xs text-[#73847D]">Makan, tagihan, rumah, transportasi</p>
                    </div>
                    <p className="text-base font-extrabold text-[#102D25]">
                      <AnimatedMoney value={needsAmount} />
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-[#E5EEE9] bg-white p-4">
                    <div>
                      <p className="text-sm font-bold text-[#102D25]">
                        Gaya Hidup ({activePreset.wants}%)
                      </p>
                      <p className="text-xs text-[#73847D]">Hiburan, langganan, jajan</p>
                    </div>
                    <p className="text-base font-extrabold text-[#B8922E]">
                      <AnimatedMoney value={wantsAmount} />
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-[#20B486]/40 bg-[#D8F4E8]/45 p-4">
                    <div>
                      <p className="text-sm font-bold text-[#063B2D]">
                        Tabungan & Aset ({activePreset.saving}%)
                      </p>
                      <p className="text-xs text-[#087F5B]">Dana darurat dan target jangka panjang</p>
                    </div>
                    <p className="text-base font-extrabold text-[#087F5B]">
                      <AnimatedMoney value={savingAmount} />
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 12. Keunggulan Aplikasi */}
      <section
        id="keunggulan"
        className="relative z-10 bg-[#063B2D] py-16 text-white sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <ScrollReveal>
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#D9B85B]/40 bg-[#D9B85B]/10 px-3 py-1 text-xs font-semibold text-[#F2DF9B]">
                  <ShieldCheck size={14} />
                  Keamanan & Keandalan
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Privasi terjamin di setiap baris data keuangan Anda.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D8F4E8]/80 sm:text-base">
                  Setiap akun terlindungi autentikasi sesi terenkripsi, validasi ketat pada seluruh
                  formulir, serta kebijakan Row Level Security di PostgreSQL Supabase.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <ul className="space-y-4 rounded-3xl border border-white/15 bg-white/5 p-6 text-sm text-[#D8F4E8] backdrop-blur-sm">
                {[
                  "Isolasi akun penuh berbasis Row Level Security (RLS) Supabase",
                  "Validasi input server-side dan proteksi brute-force di autentikasi",
                  "Mendukung format Rupiah (IDR) maupun Dolar AS (USD) dari pengaturan profil",
                  "Performa cepat dan responsif di desktop, tablet, maupun ponsel",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-full bg-[#20B486]/25 p-1 text-[#20B486]">
                      <Check size={13} />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 13. Footer Profesional */}
      <footer className="relative z-10 border-t border-[#E5EEE9] bg-white py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-8 lg:px-12">
          <div>
            <BrandLogo />
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#102D25]">
              Siap menata arus kas Anda hari ini?
            </h2>
            <p className="mt-1.5 text-sm text-[#73847D]">
              Buat akun gratis dan mulai catat pemasukan, anggaran, serta target tabungan Anda.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Link
              href="/login"
              className="flex-1 rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8] px-5 py-3 text-center text-sm font-semibold text-[#102D25] transition hover:border-[#087F5B] sm:flex-none"
            >
              Masuk ke Akun
            </Link>
            <Link
              href="/register"
              className="flex-1 rounded-2xl bg-[#087F5B] px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#063B2D] sm:flex-none"
            >
              Daftar Sekarang
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
