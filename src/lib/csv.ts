/**
 * Escapes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, tab, CR) and quotes RFC 4180 CSV cells.
 */
export function toSafeCsvCell(raw: string | number | boolean | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  let str = String(raw);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function toCsvRow(
  cells: Array<string | number | boolean | null | undefined>,
): string {
  return cells.map((cell) => toSafeCsvCell(cell)).join(",");
}
