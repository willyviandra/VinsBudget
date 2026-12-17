import { z } from "zod";

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.org",
  "test.net",
  "invalid.com",
  "fake.com",
  "fakeemail.com",
  "dummy.com",
  "none.com",
  "noemail.com",
  "asdf.com",
  "qwerty.com",
  "localhost",
  "localhost.localdomain",
  "mailinator.com",
  "mailinator.net",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "yopmail.com",
  "yopmail.fr",
  "guerrillamail.com",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "sharklasers.com",
  "10minutemail.com",
  "10minutemail.net",
  "trashmail.com",
  "trashmail.net",
  "fakeinbox.com",
  "throwawaymail.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "mintemail.com",
  "emailondeck.com",
  "mohmal.com",
  "mytemp.email",
  "burnermail.io",
  "mailnesia.com",
  "spamgourmet.com",
  "tempr.email",
  "discard.email",
  "inboxbear.com",
]);

const BLOCKED_TLDS = new Set([
  "test",
  "invalid",
  "example",
  "localhost",
  "local",
  "lan",
  "home",
  "internal",
  "onion",
  "arpa",
]);

const DOMAIN_TYPO_SUGGESTIONS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmaill.com": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmal.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "iclod.com": "icloud.com",
  "icloud.con": "icloud.com",
};

const FAKE_EMAIL_LOCALS = new Set([
  "asdf",
  "asdfg",
  "asdfgh",
  "asdfghjkl",
  "qwerty",
  "qwertyuiop",
  "zxcv",
  "zxcvbn",
  "zxcvbnm",
  "dummy",
  "fake",
  "fakeuser",
  "noemail",
  "nobody",
  "test123",
  "testing123",
  "123456",
  "12345678",
]);

const GIBBERISH_NAMES_OR_LABELS = new Set([
  "test",
  "testing",
  "tester",
  "asdf",
  "asdfg",
  "asdfgh",
  "asdfghjkl",
  "qwerty",
  "qwertyuiop",
  "zxcv",
  "zxcvbn",
  "zxcvbnm",
  "dummy",
  "fake",
  "fakeuser",
  "null",
  "undefined",
  "none",
  "admin",
  "user",
  "pengguna",
  "nama",
  "nama anda",
  "abc",
  "abcd",
  "abcde",
  "abcdef",
  "12345",
  "123456",
  "12345678",
]);

const WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "qwertyuiop",
  "abc12345",
  "admin123",
  "vinsbudget",
  "rahasia123",
  "indonesia1",
  "iloveyou",
  "letmein1",
  "welcome1",
]);

const STRICT_EMAIL_REGEX =
  /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const CONTROL_OR_DANGEROUS_REGEX = /[\u0000-\u001F\u007F<>]/;
const REPEATED_LETTERS_4_REGEX = /(\p{L})\1{3,}/iu;
const REPEATED_LETTERS_5_REGEX = /(\p{L})\1{4,}/iu;
const ALL_SAME_CHAR_REGEX = /^(\S)\1+$/;
const URL_LIKE_REGEX = /(https?:\/\/|www\.|javascript:|data:text\/html)/i;

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function hasUnsafeText(value: string): boolean {
  return CONTROL_OR_DANGEROUS_REGEX.test(value) || URL_LIKE_REGEX.test(value);
}

export function validateEmailSyntax(rawEmail: string):
  | { ok: true; email: string; domain: string }
  | { ok: false; error: string } {
  const email = rawEmail.trim().toLowerCase();

  if (!email) {
    return { ok: false, error: "Alamat email wajib diisi." };
  }
  if (email.length > 254 || hasUnsafeText(email)) {
    return { ok: false, error: "Format alamat email tidak valid." };
  }
  if (email.includes("..") || !STRICT_EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Masukkan alamat email yang valid (contoh: nama@gmail.com)." };
  }

  const [localPart, domain] = email.split("@");
  if (!localPart || !domain || localPart.length > 64) {
    return { ok: false, error: "Format alamat email tidak valid." };
  }

  const tld = domain.split(".").pop() ?? "";
  if (!/^[a-z]{2,24}$/i.test(tld) || BLOCKED_TLDS.has(tld)) {
    return { ok: false, error: "Domain email tidak valid atau tidak dapat digunakan." };
  }

  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    return {
      ok: false,
      error: "Email sementara atau domain contoh tidak diizinkan. Gunakan email pribadi Anda.",
    };
  }

  const suggestedDomain = DOMAIN_TYPO_SUGGESTIONS[domain];
  if (suggestedDomain) {
    return {
      ok: false,
      error: `Domain email "${domain}" terlihat salah ketik. Mungkin maksud Anda @${suggestedDomain}?`,
    };
  }

  const normalizedLocal = localPart.replace(/[.+_-]/g, "");
  if (
    normalizedLocal.length < 2 ||
    FAKE_EMAIL_LOCALS.has(normalizedLocal) ||
    REPEATED_LETTERS_5_REGEX.test(normalizedLocal)
  ) {
    return {
      ok: false,
      error: "Alamat email terlihat tidak valid atau hanya berupa isian acak. Gunakan email asli Anda.",
    };
  }

  return { ok: true, email, domain };
}

export function validateFullName(rawName: string):
  | { ok: true; name: string }
  | { ok: false; error: string } {
  const name = normalizeWhitespace(rawName);
  if (!name) {
    return { ok: false, error: "Nama lengkap wajib diisi." };
  }
  if (hasUnsafeText(name)) {
    return { ok: false, error: "Nama mengandung karakter atau tautan yang tidak diizinkan." };
  }
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Nama lengkap harus terdiri dari 2 hingga 80 karakter." };
  }
  if (!/^[\p{L}\s'.-]+$/u.test(name)) {
    return {
      ok: false,
      error: "Nama hanya boleh berisi huruf, spasi, titik, apostrof, atau tanda hubung.",
    };
  }

  const lettersOnly = name.replace(/[^\p{L}]/gu, "");
  if (lettersOnly.length < 2) {
    return { ok: false, error: "Masukkan nama lengkap asli Anda (minimal 2 huruf)." };
  }
  if (
    REPEATED_LETTERS_4_REGEX.test(lettersOnly) ||
    GIBBERISH_NAMES_OR_LABELS.has(name.toLowerCase())
  ) {
    return { ok: false, error: "Nama terlihat tidak valid. Mohon isi nama asli Anda dengan benar." };
  }

  return { ok: true, name };
}

export function validateRegistrationPassword(
  password: string,
  context?: { email?: string; fullName?: string },
):
  | { ok: true; password: string }
  | { ok: false; error: string } {
  if (!password || password.trim().length === 0) {
    return { ok: false, error: "Kata sandi wajib diisi." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Kata sandi minimal 8 karakter." };
  }
  if (password.length > 72) {
    return { ok: false, error: "Kata sandi maksimal 72 karakter." };
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return {
      ok: false,
      error: "Kata sandi harus mengandung kombinasi huruf dan minimal 1 angka atau simbol.",
    };
  }
  if (ALL_SAME_CHAR_REGEX.test(password) || REPEATED_LETTERS_5_REGEX.test(password)) {
    return { ok: false, error: "Kata sandi terlalu mudah ditebak. Gunakan kombinasi yang lebih bervariasi." };
  }

  const lowerPass = password.toLowerCase();
  if (WEAK_PASSWORDS.has(lowerPass)) {
    return {
      ok: false,
      error: "Kata sandi terlalu umum dan mudah ditebak. Gunakan kombinasi yang lebih aman.",
    };
  }

  if (context?.email) {
    const local = context.email.split("@")[0]?.toLowerCase() ?? "";
    if (local.length >= 3 && (lowerPass === context.email.toLowerCase() || lowerPass === local)) {
      return { ok: false, error: "Kata sandi tidak boleh sama dengan alamat email Anda." };
    }
  }

  if (context?.fullName) {
    const cleanName = context.fullName.trim().toLowerCase();
    if (cleanName.length >= 3 && lowerPass === cleanName) {
      return { ok: false, error: "Kata sandi tidak boleh sama dengan nama Anda." };
    }
  }

  return { ok: true, password };
}

export function validateCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const currentYear = new Date().getUTCFullYear();
  if (year < 2000 || year > currentYear + 2) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateMeaningfulLabel(
  raw: string,
  fieldLabel: string,
  minLength: number,
  maxLength: number,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = normalizeWhitespace(raw);
  if (!value) {
    return { ok: false, error: `${fieldLabel} wajib diisi.` };
  }
  if (hasUnsafeText(value)) {
    return { ok: false, error: `${fieldLabel} mengandung karakter atau tautan yang tidak diizinkan.` };
  }
  if (value.length < minLength || value.length > maxLength) {
    return { ok: false, error: `${fieldLabel} harus antara ${minLength} sampai ${maxLength} karakter.` };
  }
  const letters = value.replace(/[^\p{L}]/gu, "");
  if (letters.length < 2) {
    return { ok: false, error: `${fieldLabel} harus berisi keterangan yang jelas (minimal 2 huruf).` };
  }
  if (REPEATED_LETTERS_5_REGEX.test(value)) {
    return { ok: false, error: `${fieldLabel} terlihat tidak valid. Hindari pengulangan huruf berlebihan.` };
  }
  if (GIBBERISH_NAMES_OR_LABELS.has(value.toLowerCase())) {
    return { ok: false, error: `${fieldLabel} tidak boleh diisi dengan kata acak atau contoh.` };
  }
  return { ok: true, value };
}

export const uuidSchema = z.string().uuid("ID data tidak valid.");

export const MAX_MONETARY_AMOUNT = 999_999_999_999;

export const transactionPayloadSchema = z
  .object({
    description: z.string(),
    type: z.enum(["income", "expense"]),
    amount: z
      .number()
      .finite("Nominal harus berupa angka valid.")
      .positive("Jumlah harus lebih dari 0.")
      .max(MAX_MONETARY_AMOUNT, "Nominal melebihi batas maksimum yang didukung."),
    categoryId: z.string().uuid("Kategori tidak valid.").nullable().optional(),
    transactionDate: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const desc = validateMeaningfulLabel(data.description, "Deskripsi transaksi", 2, 160);
    if (!desc.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: desc.error, path: ["description"] });
    }
    if (data.transactionDate && !validateCalendarDate(data.transactionDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tanggal transaksi tidak valid.",
        path: ["transactionDate"],
      });
    }
  });

export const categoryPayloadSchema = z
  .object({
    name: z.string(),
    type: z.enum(["income", "expense"]),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Format warna tidak valid."),
  })
  .superRefine((data, ctx) => {
    const label = validateMeaningfulLabel(data.name, "Nama kategori", 2, 60);
    if (!label.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: label.error, path: ["name"] });
    }
  });

export const budgetPayloadSchema = z
  .object({
    categoryId: z.string().uuid("Pilih kategori pengeluaran yang valid."),
    amount: z
      .number()
      .finite("Batas anggaran harus berupa angka valid.")
      .positive("Batas anggaran harus lebih dari 0.")
      .max(MAX_MONETARY_AMOUNT, "Batas anggaran melebihi batas maksimum."),
    month: z.string(),
  })
  .superRefine((data, ctx) => {
    if (!validateCalendarDate(data.month)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Bulan anggaran tidak valid.",
        path: ["month"],
      });
    }
  });

export const profilePayloadSchema = z
  .object({
    full_name: z.string().optional(),
    currency: z.enum(["IDR", "USD"]).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.full_name !== undefined) {
      const checked = validateFullName(data.full_name);
      if (!checked.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: checked.error,
          path: ["full_name"],
        });
      }
    }
  });

export const savingsGoalPayloadSchema = z
  .object({
    title: z.string(),
    targetAmount: z
      .number()
      .finite("Target tabungan harus berupa angka valid.")
      .positive("Target tabungan harus lebih dari 0.")
      .max(MAX_MONETARY_AMOUNT, "Target tabungan melebihi batas maksimum."),
    currentAmount: z
      .number()
      .finite("Jumlah terkumpul harus berupa angka valid.")
      .min(0, "Jumlah terkumpul tidak boleh negatif.")
      .max(MAX_MONETARY_AMOUNT, "Jumlah terkumpul melebihi batas maksimum."),
    targetDate: z.string().nullable().optional(),
    status: z.enum(["active", "completed", "paused"]).optional(),
  })
  .superRefine((data, ctx) => {
    const label = validateMeaningfulLabel(data.title, "Nama target tabungan", 2, 80);
    if (!label.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: label.error, path: ["title"] });
    }
    if (data.targetDate && !validateCalendarDate(data.targetDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tanggal target tidak valid.",
        path: ["targetDate"],
      });
    }
  });
