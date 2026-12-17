import dns from "node:dns/promises";

const DNS_TIMEOUT_MS = 3500;

const TRUSTED_EMAIL_PROVIDERS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.id",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "aol.com",
]);

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("DNS_TIMEOUT")), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function isDefinitiveMissingDomainError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code?: unknown }).code) : "";
  return code === "ENOTFOUND" || code === "ENODATA" || code === "ENOTIMP" || code === "EREFUSED";
}

/**
 * Verifies on the server that an email's domain exists in DNS
 * and can receive mail (fast-passing known providers, or checking MX / A / AAAA records).
 */
export async function verifyEmailDomainExists(domain: string): Promise<{
  valid: boolean;
  reason?: string;
}> {
  const cleanDomain = domain.trim().toLowerCase();
  if (!cleanDomain) {
    return { valid: false, reason: "Domain email tidak valid." };
  }

  if (TRUSTED_EMAIL_PROVIDERS.has(cleanDomain)) {
    return { valid: true };
  }

  try {
    const mxRecords = await withTimeout(dns.resolveMx(cleanDomain), DNS_TIMEOUT_MS);
    const hasActiveMx = mxRecords.some(
      (record) => Boolean(record.exchange) && record.exchange.trim() !== "" && record.exchange.trim() !== ".",
    );

    if (hasActiveMx) {
      return { valid: true };
    }

    // RFC 7505 Null MX explicitly signals the domain accepts no email.
    if (mxRecords.length > 0 && !hasActiveMx) {
      return {
        valid: false,
        reason: "Domain email tersebut tidak aktif menerima email. Gunakan alamat email lain.",
      };
    }
  } catch (mxErr) {
    if (!isDefinitiveMissingDomainError(mxErr)) {
      return { valid: true };
    }

    // RFC 5321 fallback: check A or AAAA record if no MX record exists.
    try {
      const aRecords = await withTimeout(dns.resolve4(cleanDomain), DNS_TIMEOUT_MS);
      if (aRecords.length > 0) return { valid: true };
    } catch (aErr) {
      if (!isDefinitiveMissingDomainError(aErr)) {
        return { valid: true };
      }
      try {
        const aaaaRecords = await withTimeout(dns.resolve6(cleanDomain), DNS_TIMEOUT_MS);
        if (aaaaRecords.length > 0) return { valid: true };
      } catch (aaaaErr) {
        if (!isDefinitiveMissingDomainError(aaaaErr)) {
          return { valid: true };
        }
      }
    }

    return {
      valid: false,
      reason: `Domain email "${cleanDomain}" tidak ditemukan. Pastikan alamat email benar dan sudah ada.`,
    };
  }

  return {
    valid: false,
    reason: `Domain email "${cleanDomain}" tidak dapat menerima email.`,
  };
}
