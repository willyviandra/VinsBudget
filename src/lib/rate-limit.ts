import { headers } from "next/headers";

type BucketEntry = {
  timestamps: number[];
};

const globalStore = globalThis as typeof globalThis & {
  __vinsBudgetRateLimit?: Map<string, BucketEntry>;
};

const rateLimitStore = globalStore.__vinsBudgetRateLimit ?? new Map<string, BucketEntry>();
if (!globalStore.__vinsBudgetRateLimit) {
  globalStore.__vinsBudgetRateLimit = rateLimitStore;
}

export async function getClientIp(): Promise<string> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get("x-forwarded-for");
    if (forwardedFor) {
      const firstIp = forwardedFor.split(",")[0]?.trim();
      if (firstIp) return firstIp;
    }
    return headerStore.get("x-real-ip")?.trim() || "local";
  } catch {
    return "local";
  }
}

async function buildRateLimitKey(action: string, identifier?: string) {
  const ip = await getClientIp();
  return identifier ? `${action}:${ip}:${identifier.toLowerCase()}` : `${action}:${ip}`;
}

export async function checkRateLimit(options: {
  action: string;
  identifier?: string;
  maxRequests: number;
  windowMs: number;
}): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }> {
  const key = await buildRateLimitKey(options.action, options.identifier);

  const now = Date.now();
  const windowStart = now - options.windowMs;
  const entry = rateLimitStore.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= options.maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    rateLimitStore.set(key, entry);
    return { allowed: false, retryAfterSeconds };
  }

  entry.timestamps.push(now);
  rateLimitStore.set(key, entry);

  if (rateLimitStore.size > 2000) {
    for (const [entryKey, value] of rateLimitStore.entries()) {
      const fresh = value.timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        rateLimitStore.delete(entryKey);
      }
    }
  }

  return { allowed: true };
}

export async function resetRateLimit(options: { action: string; identifier?: string }) {
  const key = await buildRateLimitKey(options.action, options.identifier);
  rateLimitStore.delete(key);
}
