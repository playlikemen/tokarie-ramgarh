// Browsers drop tabs/newlines and treat "\" as "/" in URLs, so "/\t/evil.com"
// or "/\evil.com" would become protocol-relative "//evil.com".
const UNSAFE_HREF_CHARS = /[\s\\]/;

export function isSafeHref(value: string): boolean {
  if (value === "") return true;
  if (UNSAFE_HREF_CHARS.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  return /^https?:\/\/[^/]/i.test(value);
}

export function resolveSafeHref(
  raw: string | null | undefined,
  fallback: string,
): string {
  const trimmed = raw?.trim();
  return trimmed && isSafeHref(trimmed) ? trimmed : fallback;
}
