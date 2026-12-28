import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/env";

const SENSITIVE_SUBSTRINGS = [
  "password",
  "secret",
  "token",
  "authorization",
  "cookie",
  "signature",
  "address",
  "line1",
  "line2",
  "phone",
  "mobile",
  "email",
  "gstin",
  "key_secret",
  "webhook_secret",
] as const;

const SENSITIVE_TOKENS = new Set<string>([
  "password",
  "secret",
  "token",
  "authorization",
  "cookie",
  "signature",
  "address",
  "line1",
  "line2",
  "phone",
  "mobile",
  "email",
  "card",
  "upi",
  "pan",
  "gstin",
]);

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  for (const sub of SENSITIVE_SUBSTRINGS) {
    if (lower.includes(sub)) {
      return true;
    }
  }
  const tokens = key
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (const token of tokens) {
    if (SENSITIVE_TOKENS.has(token)) {
      return true;
    }
  }
  return false;
}

function scrubErrorMessage(message: string): string {
  return message
    .replace(/\bBearer\s+[^\s]+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(password|secret|token|authorization|cookie|signature|key_secret|webhook_secret)\s*([:=])\s*([^\s,;]+)/gi,
      "$1$2[REDACTED]",
    );
}

function sanitizeError(
  error: Error,
  seen: WeakSet<object>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    name: error.name,
    message: scrubErrorMessage(error.message),
  };
  const code = (error as { code?: unknown }).code;
  if (typeof code === "string" || typeof code === "number") {
    out.code = code;
  }
  const cause = (error as { cause?: unknown }).cause;
  if (cause !== undefined) {
    out.cause = redactInternal(cause, undefined, seen);
  }
  return out;
}

function redactInternal(
  value: unknown,
  key: string | undefined,
  seen: WeakSet<object>,
): unknown {
  if (key !== undefined && isSensitiveKey(key)) {
    return "[REDACTED]";
  }
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (typeof value === "symbol" || typeof value === "function") {
    return `[${typeof value}]`;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }
    seen.add(value);

    if (value instanceof Error) {
      return sanitizeError(value, seen);
    }
    if (Array.isArray(value)) {
      return value.map((item) => redactInternal(item, undefined, seen));
    }
    if (value instanceof Set) {
      return Array.from(value).map((item) =>
        redactInternal(item, undefined, seen),
      );
    }
    if (value instanceof Map) {
      const mapped: Record<string, unknown> = {};
      for (const [k, v] of value.entries()) {
        const keyStr = String(k);
        mapped[keyStr] = redactInternal(v, keyStr, seen);
      }
      return mapped;
    }

    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = redactInternal(v, k, seen);
    }
    return out;
  }
  return String(value);
}

/**
 * Recursively redacts sensitive keys and sanitizes Error objects for logs and audits.
 */
export function redactValue(value: unknown, key?: string): unknown {
  return redactInternal(value, key, new WeakSet<object>());
}

/**
 * Computes a keyed SHA-256 hash of a client IP so raw IPs are never stored in logs or audits.
 */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip || ip.trim() === "") return null;
  return createHash("sha256")
    .update(`${ip.trim()}:${env.BETTER_AUTH_SECRET}`)
    .digest("hex");
}

/**
 * Extracts the client IP from request headers: `cf-connecting-ip`, then `x-real-ip`,
 * then the LAST `x-forwarded-for` entry. Earlier `x-forwarded-for` entries are
 * client-controlled and must not be trusted.
 */
export function getClientIpFromHeaders(hdrs: Headers): string {
  const cfIp = hdrs.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = hdrs
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return forwarded?.at(-1) ?? "unknown";
}

type LogLevel = "info" | "warn" | "error";

function writeLog(level: LogLevel, event: string, data?: unknown): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(data !== undefined ? { data: redactValue(data) } : {}),
  };
  const line = `${JSON.stringify(entry)}\n`;
  if (level === "info") {
    process.stdout.write(line);
  } else {
    process.stderr.write(line);
  }
}

export const log = {
  info: (event: string, data?: unknown): void => writeLog("info", event, data),
  warn: (event: string, data?: unknown): void => writeLog("warn", event, data),
  error: (event: string, data?: unknown): void =>
    writeLog("error", event, data),
};
