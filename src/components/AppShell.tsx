"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PiggyBank,
  Tags,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import { useState } from "react";
import BrandLogo from "@/components/BrandLogo";
import { EMERALD_EASE } from "@/components/ui/MotionContainers";
import { signOutAction } from "@/lib/actions";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ListChecks },
  { href: "/budgets", label: "Anggaran", icon: WalletCards },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/reports", label: "Laporan", icon: BarChart3 },
  { href: "/categories", label: "Kategori", icon: Tags },
  { href: "/profile", label: "Profil", icon: UserRound },
] as const;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      await signOutAction();
      router.replace("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-[#102D25] lg:flex">
      {/* Sidebar Desktop Deep Emerald */}
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 flex-col justify-between bg-[#063B2D] px-5 py-7 text-white lg:flex">
        <div>
          <Link href="/dashboard" className="inline-flex px-1">
            <BrandLogo tone="dark" />
          </Link>
          <p className="mt-2 px-1 text-xs text-[#D8F4E8]/70">
            Emerald 3D Personal Finance
          </p>

          <nav className="mt-9 space-y-1.5" aria-label="Menu utama">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "text-[#063B2D]"
                      : "text-[#D8F4E8]/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebarActivePill"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#D8F4E8] to-[#FFFFFF] shadow-sm"
                    />
                  )}
                  <Icon
                    size={17}
                    className={`relative z-10 ${active ? "text-[#087F5B]" : "text-[#20B486]"}`}
                  />
                  <span className="relative z-10 font-semibold">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-5">
          <div className="rounded-2xl border border-[#D9B85B]/25 bg-white/5 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F2DF9B]">
              Keamanan Aktif
            </p>
            <p className="mt-0.5 text-xs text-[#D8F4E8]/75">
              Data keuangan terisolasi penuh per akun.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={loading}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#D8F4E8]/80 transition hover:bg-[#E46F76]/15 hover:text-[#F8B4B8] disabled:opacity-50"
          >
            <LogOut size={17} />
            {loading ? "Sedang keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Mobile & Tablet */}
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between border-b border-[#E5EEE9] bg-white/90 px-4 backdrop-blur-md lg:hidden">
          <Link href="/dashboard">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                pathname === "/profile"
                  ? "bg-[#063B2D] text-white"
                  : "bg-[#F7FAF8] text-[#102D25]"
              }`}
            >
              Profil
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Buka menu navigasi"
              className="rounded-xl border border-[#E5EEE9] bg-white p-2 text-[#102D25]"
            >
              {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </header>

        {/* Drawer Menu Mobile */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: EMERALD_EASE }}
              className="fixed inset-x-0 top-15 z-30 border-b border-[#E5EEE9] bg-[#063B2D] p-4 text-white shadow-xl lg:hidden"
            >
              <nav className="grid grid-cols-2 gap-2">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold ${
                        active
                          ? "bg-[#D8F4E8] text-[#063B2D]"
                          : "bg-white/5 text-[#D8F4E8]"
                      }`}
                    >
                      <Icon size={16} />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={loading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 py-2.5 text-xs font-semibold text-[#F8B4B8]"
              >
                <LogOut size={15} />
                {loading ? "Sedang keluar…" : "Keluar dari akun"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
            {children}
          </div>
        </main>
      </div>

      {/* Bottom Tab Mobile (5 menu inti) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-20 grid grid-cols-5 border-t border-[#E5EEE9] bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 rounded-xl py-1 text-[11px] font-semibold transition ${
                active ? "text-[#087F5B]" : "text-[#73847D]"
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
