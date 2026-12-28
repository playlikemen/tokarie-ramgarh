import { z } from "zod";
import { isSafeHref } from "@/lib/safe-href";

export const safeHrefSchema = z
  .string()
  .trim()
  .refine(isSafeHref, "Enter an internal path (/...) or valid http(s) URL.");

// Settings schemas also parse stored rows on read with a whole-object fallback,
// so an unsafe value is blanked instead of failing (and resetting) everything.
export const lenientSafeHrefSchema = z
  .string()
  .trim()
  .transform((val) => (isSafeHref(val) ? val : ""));
