"use server";

import { randomUUID } from "node:crypto";
import { createClient as createSupabaseAdminClient, type User } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { verifyEmailDomainExists } from "@/lib/email-verify";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  budgetPayloadSchema,
  categoryPayloadSchema,
  MAX_MONETARY_AMOUNT,
  normalizeWhitespace,
  profilePayloadSchema,
  savingsGoalPayloadSchema,
  transactionPayloadSchema,
  uuidSchema,
  validateEmailSyntax,
  validateFullName,
  validateRegistrationPassword,
} from "@/lib/validation";
import type {
  Budget,
  Category,
  Profile,
  SavingsGoal,
  SavingsGoalStatus,
  Transaction,
} from "@/types/database";

type DbError = {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
};

type SupabaseClient = Awaited<ReturnType<typeof createServerSupabaseClient>>;

export type AuthActionResult =
  | { ok: true; hasSession?: boolean }
  | { ok: false; error: string; field?: "fullName" | "email" | "password" | "confirmPassword" };

function formatDbError(fallback: string, error: DbError): string {
  const code = error.code ?? "";
  const msg = error.message ?? "";
  const lower = msg.toLowerCase();

  if (
    code === "PGRST205" ||
    code === "42P01" ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  ) {
    return "Tabel database belum tersedia di Supabase. Pastikan skema database sudah dijalankan.";
  }

  if (
    code === "42501" ||
    lower.includes("permission denied") ||
    lower.includes("row-level security")
  ) {
    return "Akses database ditolak oleh kebijakan keamanan akun (RLS).";
  }

  if (code === "PGRST116") {
    return "Data tidak ditemukan atau Anda tidak memiliki akses ke data tersebut.";
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("network")
  ) {
    return "Tidak dapat terhubung ke server Supabase. Periksa koneksi internet Anda lalu coba lagi.";
  }

  const detail = [code, msg].filter(Boolean).join(": ");
  return detail ? `${fallback} (${detail})` : fallback;
}

function isMissingTableError(error: DbError | null | undefined) {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist")
  );
}

function isMissingRpcError(error: DbError | null | undefined) {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return code === "PGRST202" || code === "42883" || msg.includes("could not find the function");
}

async function requireUser() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  return { supabase, user };
}

async function assertOwnedCategory(
  supabase: SupabaseClient,
  userId: string,
  categoryId: string,
  expectedType?: "income" | "expense",
) {
  const { data, error } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(formatDbError("Gagal memverifikasi kategori.", error));
  }
  if (!data) {
    throw new Error("Kategori tidak ditemukan atau bukan milik akun Anda.");
  }
  if (expectedType && data.type !== expectedType) {
    throw new Error(
      expectedType === "expense"
        ? "Kategori yang dipilih harus bertipe Pengeluaran."
        : "Kategori yang dipilih harus bertipe Pemasukan.",
    );
  }
}

function getAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createSupabaseAdminClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function checkEmailRegisteredInSupabase(
  supabase: SupabaseClient,
  email: string,
): Promise<boolean | null> {
  try {
    const { data, error } = await supabase.rpc("check_email_registered", { p_email: email });
    if (!error && typeof data === "boolean") {
      return data;
    }
  } catch {
    // Fallback below
  }

  const admin = getAdminSupabaseClient();
  if (admin) {
    try {
      const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (data?.users) {
        return data.users.some((u) => u.email?.toLowerCase() === email.toLowerCase());
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function tryAutoConfirmEmail(supabase: SupabaseClient, email: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("confirm_unconfirmed_email", { p_email: email });
    if (!error && data === true) return true;
  } catch {
    // Try admin fallback
  }

  const admin = getAdminSupabaseClient();
  if (admin) {
    try {
      const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const target = data?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (target && !target.email_confirmed_at) {
        const { error } = await admin.auth.admin.updateUserById(target.id, {
          email_confirm: true,
        });
        return !error;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function readMetadataSavingsGoals(user: User): SavingsGoal[] {
  const raw = user.user_metadata?.savings_goals;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is SavingsGoal =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as SavingsGoal).id === "string" &&
        typeof (item as SavingsGoal).title === "string",
    )
    .map((item) => ({
      id: item.id,
      user_id: item.user_id || user.id,
      title: item.title,
      target_amount: Number(item.target_amount) || 0,
      current_amount: Number(item.current_amount) || 0,
      target_date: item.target_date ?? null,
      status:
        item.status === "completed" || item.status === "paused" ? item.status : "active",
      created_at: item.created_at || new Date().toISOString(),
      updated_at: item.updated_at || new Date().toISOString(),
    }));
}

async function writeMetadataSavingsGoals(supabase: SupabaseClient, goals: SavingsGoal[]) {
  const { error } = await supabase.auth.updateUser({
    data: { savings_goals: goals },
  });
  if (error) {
    throw new Error("Gagal menyimpan target tabungan ke akun Anda. Silakan coba lagi.");
  }
}

async function fetchTransactions(supabase: SupabaseClient, userId: string): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(formatDbError("Gagal memuat daftar transaksi.", error));
  return (data ?? []) as Transaction[];
}

async function fetchCategories(supabase: SupabaseClient, userId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("type")
    .order("name");

  if (error) throw new Error(formatDbError("Gagal memuat kategori.", error));
  return (data ?? []) as Category[];
}

async function fetchBudgets(supabase: SupabaseClient, userId: string): Promise<Budget[]> {
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .order("month", { ascending: false });

  if (error) throw new Error(formatDbError("Gagal memuat data anggaran.", error));
  return (data ?? []) as Budget[];
}

async function fetchProfile(
  supabase: SupabaseClient,
  user: User,
): Promise<Profile & { email: string | null }> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(formatDbError("Gagal memuat profil.", error));

  if (!data) {
    const { data: created, error: insertError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: (user.user_metadata?.full_name as string | undefined) || "",
          currency: "IDR",
        },
        { onConflict: "id" },
      )
      .select()
      .single();
    if (insertError) throw new Error(formatDbError("Gagal menyiapkan profil.", insertError));
    return { ...(created as Profile), email: user.email ?? null };
  }

  return { ...(data as Profile), email: user.email ?? null };
}

async function fetchSavingsGoals(supabase: SupabaseClient, user: User): Promise<SavingsGoal[]> {
  const { data, error } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return readMetadataSavingsGoals(user);
    }
    throw new Error(formatDbError("Gagal memuat target tabungan.", error));
  }

  return (data ?? []) as SavingsGoal[];
}

export async function getTransactions(): Promise<Transaction[]> {
  const { supabase, user } = await requireUser();
  return fetchTransactions(supabase, user.id);
}

export async function addTransaction(input: {
  description: string;
  type: "income" | "expense";
  amount: number;
  categoryId?: string | null;
  transactionDate?: string;
}) {
  const parsed = transactionPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data transaksi tidak valid.");
  }

  const { supabase, user } = await requireUser();
  if (parsed.data.categoryId) {
    await assertOwnedCategory(supabase, user.id, parsed.data.categoryId, parsed.data.type);
  }

  const today = new Date().toISOString().split("T")[0];
  const cleanDescription = normalizeWhitespace(parsed.data.description);

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      description: cleanDescription,
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category_id: parsed.data.categoryId || null,
      transaction_date: parsed.data.transactionDate || today,
    })
    .select()
    .single();

  if (error) throw new Error(formatDbError("Gagal menyimpan transaksi.", error));

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/reports");
  return data as Transaction;
}

export async function updateTransaction(
  id: string,
  input: {
    description: string;
    type: "income" | "expense";
    amount: number;
    categoryId?: string | null;
    transactionDate?: string;
  },
) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID transaksi tidak valid.");
  }

  const parsed = transactionPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data transaksi tidak valid.");
  }

  const { supabase, user } = await requireUser();
  if (parsed.data.categoryId) {
    await assertOwnedCategory(supabase, user.id, parsed.data.categoryId, parsed.data.type);
  }

  const cleanDescription = normalizeWhitespace(parsed.data.description);

  const { data, error } = await supabase
    .from("transactions")
    .update({
      description: cleanDescription,
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category_id: parsed.data.categoryId || null,
      ...(parsed.data.transactionDate ? { transaction_date: parsed.data.transactionDate } : {}),
    })
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(formatDbError("Gagal memperbarui transaksi.", error));

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/reports");
  return data as Transaction;
}

export async function deleteTransaction(id: string) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID transaksi tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) throw new Error(formatDbError("Gagal menghapus transaksi.", error));

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/reports");
}

export async function getCategories(): Promise<Category[]> {
  const { supabase, user } = await requireUser();
  return fetchCategories(supabase, user.id);
}

export async function addCategory(input: {
  name: string;
  type: "income" | "expense";
  color: string;
}) {
  const parsed = categoryPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data kategori tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: user.id,
      name: normalizeWhitespace(parsed.data.name),
      type: parsed.data.type,
      color: parsed.data.color,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Kategori dengan nama dan jenis tersebut sudah ada.");
    }
    throw new Error(formatDbError("Gagal menambah kategori.", error));
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return data as Category;
}

export async function updateCategory(
  id: string,
  input: {
    name: string;
    type: "income" | "expense";
    color: string;
  },
) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID kategori tidak valid.");
  }

  const parsed = categoryPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data kategori tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: normalizeWhitespace(parsed.data.name),
      type: parsed.data.type,
      color: parsed.data.color,
    })
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Kategori dengan nama dan jenis tersebut sudah ada.");
    }
    throw new Error(formatDbError("Gagal memperbarui kategori.", error));
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return data as Category;
}

export async function deleteCategory(id: string) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID kategori tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) throw new Error(formatDbError("Gagal menghapus kategori.", error));

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

export async function seedDefaultCategories(): Promise<Category[]> {
  const { supabase, user } = await requireUser();
  const defaults = [
    { user_id: user.id, name: "Makanan & Minuman", type: "expense", color: "#087F5B" },
    { user_id: user.id, name: "Transportasi", type: "expense", color: "#D9B85B" },
    { user_id: user.id, name: "Tagihan & Rumah", type: "expense", color: "#063B2D" },
    { user_id: user.id, name: "Belanja Harian", type: "expense", color: "#E46F76" },
    { user_id: user.id, name: "Gaji Utama", type: "income", color: "#0B956D" },
    { user_id: user.id, name: "Proyek Lepas", type: "income", color: "#20B486" },
  ];

  const { error } = await supabase
    .from("categories")
    .upsert(defaults, { onConflict: "user_id,name,type", ignoreDuplicates: true });

  if (error) throw new Error(formatDbError("Gagal membuat kategori bawaan.", error));

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  return fetchCategories(supabase, user.id);
}

export async function getBudgets(): Promise<Budget[]> {
  const { supabase, user } = await requireUser();
  return fetchBudgets(supabase, user.id);
}

export async function upsertBudget(input: {
  categoryId: string;
  amount: number;
  month: string;
}) {
  const parsed = budgetPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data anggaran tidak valid.");
  }

  const { supabase, user } = await requireUser();
  await assertOwnedCategory(supabase, user.id, parsed.data.categoryId, "expense");

  const normalizedMonth = `${parsed.data.month.slice(0, 7)}-01`;

  const { data, error } = await supabase
    .from("budgets")
    .upsert(
      {
        user_id: user.id,
        category_id: parsed.data.categoryId,
        amount: Number(parsed.data.amount.toFixed(2)),
        month: normalizedMonth,
      },
      { onConflict: "user_id,category_id,month" },
    )
    .select()
    .single();

  if (error) throw new Error(formatDbError("Gagal menyimpan anggaran.", error));

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return data as Budget;
}

export async function deleteBudget(id: string) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID anggaran tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) throw new Error(formatDbError("Gagal menghapus anggaran.", error));

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

export async function getProfile(): Promise<Profile & { email: string | null }> {
  const { supabase, user } = await requireUser();
  return fetchProfile(supabase, user);
}

export async function updateProfile(input: { full_name?: string; currency?: string }) {
  const parsed = profilePayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data profil tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const payload: { id: string; full_name?: string; currency?: string; updated_at: string } = {
    id: user.id,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.full_name !== undefined) {
    payload.full_name = normalizeWhitespace(parsed.data.full_name);
  }
  if (parsed.data.currency !== undefined) {
    payload.currency = parsed.data.currency;
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" });

  if (error) throw new Error(formatDbError("Gagal memperbarui profil.", error));

  revalidatePath("/profile");
  revalidatePath("/dashboard");
}

export async function getSavingsGoalsSafe(): Promise<{
  goals: SavingsGoal[];
  tableReady: boolean;
}> {
  const { supabase, user } = await requireUser();
  const goals = await fetchSavingsGoals(supabase, user);
  return { goals, tableReady: true };
}

export async function addSavingsGoal(input: {
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string | null;
  status?: SavingsGoalStatus;
}) {
  const parsed = savingsGoalPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data target tabungan tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const cleanTitle = normalizeWhitespace(parsed.data.title);
  const targetAmount = Number(parsed.data.targetAmount.toFixed(2));
  const currentAmount = Number(parsed.data.currentAmount.toFixed(2));
  const targetDate = parsed.data.targetDate || null;
  const resolvedStatus: SavingsGoalStatus =
    parsed.data.status ?? (currentAmount >= targetAmount ? "completed" : "active");

  const { data, error } = await supabase
    .from("savings_goals")
    .insert({
      user_id: user.id,
      title: cleanTitle,
      target_amount: targetAmount,
      current_amount: currentAmount,
      target_date: targetDate,
      status: resolvedStatus,
    })
    .select()
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      const now = new Date().toISOString();
      const newGoal: SavingsGoal = {
        id: randomUUID(),
        user_id: user.id,
        title: cleanTitle,
        target_amount: targetAmount,
        current_amount: currentAmount,
        target_date: targetDate,
        status: resolvedStatus,
        created_at: now,
        updated_at: now,
      };
      const existing = readMetadataSavingsGoals(user);
      if (existing.length >= 40) {
        throw new Error("Batas maksimal target tabungan tercapai (40 target).");
      }
      await writeMetadataSavingsGoals(supabase, [newGoal, ...existing]);
      revalidatePath("/savings");
      revalidatePath("/dashboard");
      return newGoal;
    }
    throw new Error(formatDbError("Gagal menyimpan target tabungan.", error));
  }

  revalidatePath("/savings");
  revalidatePath("/dashboard");
  return data as SavingsGoal;
}

export async function updateSavingsGoal(
  id: string,
  input: {
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate?: string | null;
    status?: SavingsGoalStatus;
  },
) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID target tabungan tidak valid.");
  }

  const parsed = savingsGoalPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Data target tabungan tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const cleanTitle = normalizeWhitespace(parsed.data.title);
  const targetAmount = Number(parsed.data.targetAmount.toFixed(2));
  const currentAmount = Number(parsed.data.currentAmount.toFixed(2));
  const targetDate = parsed.data.targetDate || null;
  const resolvedStatus: SavingsGoalStatus =
    parsed.data.status === "paused"
      ? "paused"
      : currentAmount >= targetAmount
        ? "completed"
        : parsed.data.status ?? "active";

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      title: cleanTitle,
      target_amount: targetAmount,
      current_amount: currentAmount,
      target_date: targetDate,
      status: resolvedStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      const existing = readMetadataSavingsGoals(user);
      const targetIndex = existing.findIndex((g) => g.id === validId.data);
      if (targetIndex === -1) {
        throw new Error("Target tabungan tidak ditemukan.");
      }
      const updatedGoal: SavingsGoal = {
        ...existing[targetIndex],
        title: cleanTitle,
        target_amount: targetAmount,
        current_amount: currentAmount,
        target_date: targetDate,
        status: resolvedStatus,
        updated_at: new Date().toISOString(),
      };
      const next = [...existing];
      next[targetIndex] = updatedGoal;
      await writeMetadataSavingsGoals(supabase, next);
      revalidatePath("/savings");
      revalidatePath("/dashboard");
      return updatedGoal;
    }
    throw new Error(formatDbError("Gagal memperbarui target tabungan.", error));
  }

  revalidatePath("/savings");
  revalidatePath("/dashboard");
  return data as SavingsGoal;
}

export async function addSavingsDeposit(id: string, depositAmount: number) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID target tabungan tidak valid.");
  }
  if (
    !Number.isFinite(depositAmount) ||
    depositAmount <= 0 ||
    depositAmount > MAX_MONETARY_AMOUNT
  ) {
    throw new Error("Nominal setoran tabungan harus lebih dari 0.");
  }

  const { supabase, user } = await requireUser();
  const { data: existing, error: fetchError } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .single();

  if (fetchError) {
    if (isMissingTableError(fetchError)) {
      const goals = readMetadataSavingsGoals(user);
      const targetIndex = goals.findIndex((g) => g.id === validId.data);
      if (targetIndex === -1) {
        throw new Error("Target tabungan tidak ditemukan.");
      }
      const current = goals[targetIndex];
      const nextAmount = Number(
        Math.min(Number(current.current_amount) + depositAmount, MAX_MONETARY_AMOUNT).toFixed(2),
      );
      const nextStatus: SavingsGoalStatus =
        nextAmount >= Number(current.target_amount)
          ? "completed"
          : current.status === "paused"
            ? "paused"
            : "active";
      const updatedGoal: SavingsGoal = {
        ...current,
        current_amount: nextAmount,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      const next = [...goals];
      next[targetIndex] = updatedGoal;
      await writeMetadataSavingsGoals(supabase, next);
      revalidatePath("/savings");
      revalidatePath("/dashboard");
      return updatedGoal;
    }
    throw new Error(formatDbError("Target tabungan tidak ditemukan.", fetchError));
  }

  if (!existing) {
    throw new Error("Target tabungan tidak ditemukan.");
  }

  const nextAmount = Math.min(
    Number(existing.current_amount) + depositAmount,
    MAX_MONETARY_AMOUNT,
  );
  const nextStatus: SavingsGoalStatus =
    nextAmount >= Number(existing.target_amount)
      ? "completed"
      : existing.status === "paused"
        ? "paused"
        : "active";

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      current_amount: Number(nextAmount.toFixed(2)),
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(formatDbError("Gagal menambah setoran tabungan.", error));

  revalidatePath("/savings");
  revalidatePath("/dashboard");
  return data as SavingsGoal;
}

export async function deleteSavingsGoal(id: string) {
  const validId = uuidSchema.safeParse(id);
  if (!validId.success) {
    throw new Error(validId.error.issues[0]?.message || "ID target tabungan tidak valid.");
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    if (isMissingTableError(error)) {
      const goals = readMetadataSavingsGoals(user);
      const next = goals.filter((g) => g.id !== validId.data);
      await writeMetadataSavingsGoals(supabase, next);
      revalidatePath("/savings");
      revalidatePath("/dashboard");
      return;
    }
    throw new Error(formatDbError("Gagal menghapus target tabungan.", error));
  }

  revalidatePath("/savings");
  revalidatePath("/dashboard");
}

export async function getFinanceSnapshot() {
  const { supabase, user } = await requireUser();
  const [transactions, categories, budgets, profile, savingsGoals] = await Promise.all([
    fetchTransactions(supabase, user.id),
    fetchCategories(supabase, user.id),
    fetchBudgets(supabase, user.id),
    fetchProfile(supabase, user),
    fetchSavingsGoals(supabase, user),
  ]);

  return {
    transactions,
    categories,
    budgets,
    profile,
    savingsGoals,
    savingsTableReady: true,
  };
}

function mapAuthError(message: string, emailIsKnownRegistered?: boolean | null) {
  const lower = message.toLowerCase();
  if (
    lower.includes("user not found") ||
    lower.includes("email not found") ||
    lower.includes("no user found")
  ) {
    return "Email tidak ditemukan.";
  }
  if (lower.includes("invalid login credentials")) {
    return emailIsKnownRegistered
      ? "Kata sandi salah. Silakan periksa kembali kata sandi Anda."
      : "Email tidak ditemukan atau kata sandi salah.";
  }
  if (lower.includes("email not confirmed")) {
    return "Akun Anda belum aktif karena konfirmasi email di Supabase masih menyala. Cek kotak masuk email Anda atau matikan 'Confirm email' di Supabase Authentication.";
  }
  if (lower.includes("already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan email tersebut.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal 8 karakter.";
  }
  if (lower.includes("email rate limit exceeded") || lower.includes("email rate limit")) {
    return "Batas pengiriman email konfirmasi Supabase tercapai. Matikan 'Confirm email' di Supabase Authentication → Providers → Email atau jalankan supabase/migration-secure-account.sql.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit exceeded")) {
    return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba kembali.";
  }
  if (lower.includes("failed to fetch") || lower.includes("fetch failed") || lower.includes("network")) {
    return "Tidak dapat terhubung ke server Supabase. Periksa koneksi internet Anda lalu coba lagi.";
  }
  return "Terjadi kendala saat memproses akun. Silakan coba lagi beberapa saat.";
}

export async function signInAction(input: {
  email: string;
  password: string;
  website?: string;
}): Promise<AuthActionResult> {
  if (input.website && input.website.trim().length > 0) {
    return { ok: false, error: "Permintaan ditolak oleh sistem keamanan." };
  }

  const emailCheck = validateEmailSyntax(input.email);
  if (!emailCheck.ok) {
    return { ok: false, field: "email", error: emailCheck.error };
  }

  if (!input.password || input.password.length < 6 || input.password.length > 128) {
    return { ok: false, field: "password", error: "Kata sandi minimal 6 karakter." };
  }

  const limiter = await checkRateLimit({
    action: "signin",
    identifier: emailCheck.email,
    maxRequests: 12,
    windowMs: 5 * 60 * 1000,
  });
  if (!limiter.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${limiter.retryAfterSeconds} detik.`,
    };
  }

  const domainCheck = await verifyEmailDomainExists(emailCheck.domain);
  if (!domainCheck.valid) {
    return {
      ok: false,
      field: "email",
      error: domainCheck.reason || "Email tidak ditemukan.",
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const isRegistered = await checkEmailRegisteredInSupabase(supabase, emailCheck.email);

    if (isRegistered === false) {
      return {
        ok: false,
        field: "email",
        error: "Email tidak ditemukan. Pastikan email sudah terdaftar atau buat akun baru terlebih dahulu.",
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: emailCheck.email,
      password: input.password,
    });
    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        const confirmed = await tryAutoConfirmEmail(supabase, emailCheck.email);
        if (confirmed) {
          const retry = await supabase.auth.signInWithPassword({
            email: emailCheck.email,
            password: input.password,
          });
          if (!retry.error) {
            await resetRateLimit({ action: "signin", identifier: emailCheck.email });
            revalidatePath("/", "layout");
            return { ok: true };
          }
          return {
            ok: false,
            field: "password",
            error: mapAuthError(retry.error.message, true),
          };
        }
      }
      return {
        ok: false,
        field: isRegistered ? "password" : undefined,
        error: mapAuthError(error.message, isRegistered),
      };
    }

    await resetRateLimit({ action: "signin", identifier: emailCheck.email });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal masuk ke akun.";
    return { ok: false, error: mapAuthError(msg) };
  }
}

export async function signUpAction(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword?: string;
  website?: string;
}): Promise<AuthActionResult> {
  if (input.website && input.website.trim().length > 0) {
    return { ok: false, error: "Permintaan ditolak oleh sistem keamanan." };
  }

  const nameCheck = validateFullName(input.fullName);
  if (!nameCheck.ok) {
    return { ok: false, field: "fullName", error: nameCheck.error };
  }

  const emailCheck = validateEmailSyntax(input.email);
  if (!emailCheck.ok) {
    return { ok: false, field: "email", error: emailCheck.error };
  }

  const passwordCheck = validateRegistrationPassword(input.password, {
    email: emailCheck.email,
    fullName: nameCheck.name,
  });
  if (!passwordCheck.ok) {
    return { ok: false, field: "password", error: passwordCheck.error };
  }

  if (input.confirmPassword !== undefined && input.confirmPassword !== input.password) {
    return {
      ok: false,
      field: "confirmPassword",
      error: "Konfirmasi kata sandi tidak cocok.",
    };
  }

  const limiter = await checkRateLimit({
    action: "signup",
    identifier: emailCheck.email,
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limiter.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${limiter.retryAfterSeconds} detik.`,
    };
  }

  const domainCheck = await verifyEmailDomainExists(emailCheck.domain);
  if (!domainCheck.valid) {
    return {
      ok: false,
      field: "email",
      error: domainCheck.reason || "Domain email tidak aktif atau tidak ditemukan.",
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const alreadyRegistered = await checkEmailRegisteredInSupabase(supabase, emailCheck.email);
    if (alreadyRegistered === true) {
      return {
        ok: false,
        field: "email",
        error: "Email ini sudah terdaftar. Silakan masuk menggunakan email tersebut.",
      };
    }

    const admin = getAdminSupabaseClient();
    if (admin) {
      const { error: createErr } = await admin.auth.admin.createUser({
        email: emailCheck.email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: nameCheck.name },
      });
      if (createErr) {
        return { ok: false, error: mapAuthError(createErr.message) };
      }

      const { error: loginErr } = await supabase.auth.signInWithPassword({
        email: emailCheck.email,
        password: input.password,
      });
      if (loginErr) {
        return { ok: false, error: mapAuthError(loginErr.message, true) };
      }
      await resetRateLimit({ action: "signup", identifier: emailCheck.email });
      revalidatePath("/", "layout");
      return { ok: true, hasSession: true };
    }

    const { data, error } = await supabase.auth.signUp({
      email: emailCheck.email,
      password: input.password,
      options: { data: { full_name: nameCheck.name } },
    });
    if (error) return { ok: false, error: mapAuthError(error.message) };

    // Supabase returns no identities when email already belongs to an account.
    if (!data.user?.identities?.length) {
      return {
        ok: false,
        field: "email",
        error: "Email ini sudah terdaftar. Silakan masuk menggunakan email tersebut.",
      };
    }

    if (data.session) {
      await resetRateLimit({ action: "signup", identifier: emailCheck.email });
      revalidatePath("/", "layout");
      return { ok: true, hasSession: true };
    }

    // Jika Confirm Email di Supabase masih aktif, coba konfirmasi otomatis lalu langsung login.
    await tryAutoConfirmEmail(supabase, emailCheck.email);
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email: emailCheck.email,
      password: input.password,
    });
    if (!loginError && loginData.session) {
      await resetRateLimit({ action: "signup", identifier: emailCheck.email });
      revalidatePath("/", "layout");
      return { ok: true, hasSession: true };
    }

    await resetRateLimit({ action: "signup", identifier: emailCheck.email });
    return { ok: true, hasSession: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal membuat akun.";
    return { ok: false, error: mapAuthError(msg) };
  }
}

export async function deleteAccountAction() {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.rpc("delete_own_account");

  if (error) {
    if (!isMissingRpcError(error)) {
      throw new Error(formatDbError("Gagal menghapus akun.", error));
    }

    // Fallback bila fungsi RPC delete_own_account belum dipasang di Supabase
    await Promise.all([
      supabase.from("budgets").delete().eq("user_id", user.id),
      supabase.from("transactions").delete().eq("user_id", user.id),
      supabase.from("categories").delete().eq("user_id", user.id),
      supabase.from("profiles").delete().eq("id", user.id),
    ]);

    const admin = getAdminSupabaseClient();
    if (admin) {
      const { error: adminErr } = await admin.auth.admin.deleteUser(user.id);
      if (adminErr) {
        throw new Error("Data keuangan dihapus, namun gagal menghapus akun auth.");
      }
    }
  }

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}

export async function signOutAction() {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  } catch {
    // Abaikan error jaringan saat keluar agar pengguna tetap keluar dari sesi lokal.
  }
  revalidatePath("/", "layout");
}
