"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { DashboardCard } from "@/components/ui/Cards";
import {
  ModalShell,
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionContainers";
import { useToast } from "@/components/ui/ToastProvider";
import {
  addCategory,
  deleteCategory,
  seedDefaultCategories,
  updateCategory,
} from "@/lib/actions";
import { validateMeaningfulLabel } from "@/lib/validation";
import type { Category } from "@/types/database";

const SWATCHES = ["#087F5B", "#20B486", "#063B2D", "#D9B85B", "#C97A40", "#E46F76", "#4E6B61"];

export default function CategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] = useState(initialCategories);
  const [filterType, setFilterType] = useState<"all" | "expense" | "income">("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState(SWATCHES[0]);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visible = useMemo(() => {
    if (filterType === "all") return categories;
    return categories.filter((c) => c.type === filterType);
  }, [categories, filterType]);

  function openCreate() {
    setEditingId(null);
    setName("");
    setType("expense");
    setColor(SWATCHES[0]);
    setError("");
    setModalOpen(true);
  }

  function openEdit(cat: Category) {
    setEditingId(cat.id);
    setName(cat.name);
    setType(cat.type);
    setColor(cat.color);
    setError("");
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const labelCheck = validateMeaningfulLabel(name, "Nama kategori", 2, 60);
    if (!labelCheck.ok) {
      setError(labelCheck.error);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateCategory(editingId, {
          name: labelCheck.value,
          type,
          color,
        });
        setCategories((prev) => prev.map((c) => (c.id === editingId ? updated : c)));
        toast({ title: "Kategori diperbarui", description: updated.name });
      } else {
        const created = await addCategory({
          name: labelCheck.value,
          type,
          color,
        });
        setCategories((prev) => [...prev, created]);
        toast({ title: "Kategori ditambahkan", description: created.name });
      }
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan kategori.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setConfirmDeleteId(null);
      toast({ title: "Kategori dihapus", tone: "info" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kategori.");
    }
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    setError("");
    try {
      const seeded = await seedDefaultCategories();
      setCategories(seeded);
      toast({ title: "Kategori bawaan siap", description: "6 kategori dasar telah ditambahkan." });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat kategori bawaan.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <PageTransition className="space-y-7 pb-20 lg:pb-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
            Struktur Pos Keuangan
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102D25]">
            Kategori
          </h1>
          <p className="mt-1 text-sm text-[#73847D]">
            Kelompokkan setiap pemasukan dan pengeluaran dengan kode warna yang rapi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex w-fit items-center gap-2 rounded-2xl bg-[#087F5B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#063B2D]"
        >
          <Plus size={16} />
          Kategori baru
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-2xl border border-[#E5EEE9] bg-white p-1 text-xs font-semibold">
          {(
            [
              ["all", "Semua"],
              ["expense", "Pengeluaran"],
              ["income", "Pemasukan"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`rounded-xl px-3.5 py-1.5 transition ${
                filterType === key
                  ? "bg-[#063B2D] text-white"
                  : "text-[#73847D] hover:text-[#102D25]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#73847D]">{visible.length} kategori</p>
      </div>

      {error && !modalOpen && (
        <p className="rounded-2xl border border-[#E46F76]/35 bg-[#FDF2F3] px-4 py-3 text-sm text-[#C64951]">
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <DashboardCard hover={false} className="border-dashed p-10 text-center">
          <p className="text-base font-bold text-[#102D25]">Belum ada kategori di akun Anda</p>
          <p className="mt-1 text-sm text-[#73847D]">
            Buat kategori sendiri atau isi 6 kategori harian bawaan dalam satu klik.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="rounded-2xl bg-[#063B2D] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {seeding ? "Menyiapkan…" : "Buat kategori bawaan"}
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-2xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Buat manual
            </button>
          </div>
        </DashboardCard>
      ) : (
        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((category) => (
            <StaggerItem key={category.id}>
              <DashboardCard className="transition-colors hover:border-[#20B486]/55">
                <div className="flex items-center justify-between">
                  <span
                    style={{ backgroundColor: category.color }}
                    className="h-4 w-4 rounded-full ring-4 ring-[#F7FAF8]"
                  />

                  {confirmDeleteId === category.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(category.id)}
                        className="rounded-lg bg-[#E46F76] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-[#E5EEE9] px-2.5 py-1 text-[11px] text-[#73847D]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(category)}
                        aria-label="Ubah kategori"
                        className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#087F5B]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(category.id)}
                        aria-label="Hapus kategori"
                        className="rounded-xl p-1.5 text-[#73847D] transition hover:bg-[#FDF2F3] hover:text-[#E46F76]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>

                <h2 className="mt-5 text-base font-bold text-[#102D25]">{category.name}</h2>
                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    category.type === "income"
                      ? "bg-[#D8F4E8] text-[#087F5B]"
                      : "bg-[#FDF2F3] text-[#E46F76]"
                  }`}
                >
                  {category.type === "income" ? "Pemasukan" : "Pengeluaran"}
                </span>
              </DashboardCard>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      <ModalShell open={modalOpen} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
                Kelola Kategori
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-[#102D25]">
                {editingId ? "Ubah kategori" : "Buat kategori baru"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup modal"
              className="rounded-xl p-1.5 text-[#73847D] hover:bg-[#F7FAF8]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-[#102D25]">
              Nama kategori
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Makanan, Transportasi"
                className="mt-1.5 w-full rounded-2xl border border-[#E5EEE9] bg-[#F7FAF8]/70 px-4 py-2.5 text-sm outline-none focus:border-[#0B956D] focus:bg-white"
              />
            </label>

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
                  onClick={() => setType(val)}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${
                    type === val
                      ? "bg-[#063B2D] text-white"
                      : "text-[#73847D] hover:text-[#102D25]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-[#102D25]">Warna penanda</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                {SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Pilih warna ${swatch}`}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      color === swatch ? "scale-110 border-[#063B2D]" : "border-transparent"
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  aria-label="Warna kustom"
                  className="h-7 w-10 cursor-pointer rounded-lg border border-[#E5EEE9] bg-white p-0.5"
                />
              </div>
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
              {saving
                ? "Menyimpan…"
                : editingId
                  ? "Simpan perubahan"
                  : "Simpan kategori"}
            </button>
          </div>
        </form>
      </ModalShell>
    </PageTransition>
  );
}
