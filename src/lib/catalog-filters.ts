import { z } from "zod";

export const CATALOG_SORTS = [
  "relevance",
  "newest",
  "popular",
  "price_asc",
  "price_desc",
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

const optTrimmedString = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (typeof raw !== "string") return undefined;
    const trimmed = raw.trim();
    return trimmed === "" ? undefined : trimmed;
  });

const optNonNegInt = z
  .union([z.string(), z.number(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (raw === undefined || raw === null || raw === "") return undefined;
    const num = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(num) || num < 0) return undefined;
    return Math.floor(num);
  });

const optBoolFlag = z
  .union([z.string(), z.boolean(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (raw === true || raw === "1" || raw === "true") return true;
    return undefined;
  });

export const catalogFilterSchema = z.object({
  q: optTrimmedString,
  category: optTrimmedString,
  sub: optTrimmedString,
  min: optNonNegInt,
  max: optNonNegInt,
  inStock: optBoolFlag,
  seller: optTrimmedString,
  rating: optNonNegInt.transform((v) =>
    v !== undefined && v >= 1 && v <= 5 ? v : undefined,
  ),
  discount: optNonNegInt.transform((v) =>
    v !== undefined && v >= 1 && v <= 99 ? v : undefined,
  ),
  locality: optTrimmedString,
  sort: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): CatalogSort => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (raw && (CATALOG_SORTS as readonly string[]).includes(raw)) {
        return raw as CatalogSort;
      }
      return "newest";
    }),
  page: optNonNegInt.transform((v) => (v && v >= 1 ? v : 1)),
});

export type CatalogFilters = z.infer<typeof catalogFilterSchema>;

export function parseCatalogFilters(
  raw: Record<string, string | string[] | undefined>,
): CatalogFilters {
  const parsed = catalogFilterSchema.parse(raw);
  // Default sort to relevance when a search query is present and sort wasn't explicitly set
  const rawSort = Array.isArray(raw.sort) ? raw.sort[0] : raw.sort;
  if (parsed.q && !rawSort) {
    return { ...parsed, sort: "relevance" };
  }
  return parsed;
}

export function buildCatalogHref(
  basePath: string,
  filters: Partial<CatalogFilters>,
): string {
  const sp = new URLSearchParams();
  if (filters.q) sp.set("q", filters.q);
  if (filters.category) sp.set("category", filters.category);
  if (filters.sub) sp.set("sub", filters.sub);
  if (filters.min !== undefined) sp.set("min", String(filters.min));
  if (filters.max !== undefined) sp.set("max", String(filters.max));
  if (filters.inStock) sp.set("inStock", "1");
  if (filters.seller) sp.set("seller", filters.seller);
  if (filters.rating !== undefined) sp.set("rating", String(filters.rating));
  if (filters.discount !== undefined) sp.set("discount", String(filters.discount));
  if (filters.locality) sp.set("locality", filters.locality);
  if (filters.sort && filters.sort !== "newest") sp.set("sort", filters.sort);
  if (filters.page && filters.page > 1) sp.set("page", String(filters.page));

  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
