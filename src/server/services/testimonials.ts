import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { testimonials } from "@/server/db/schema/content";

export interface PublicTestimonial {
  id: string;
  authorName: string;
  authorLocality: string | null;
  body: string;
  isDemo: boolean;
}

/**
 * Returns active testimonials. In production, hides demo-only rows per seed honesty policy.
 */
export async function listActiveTestimonials(): Promise<PublicTestimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("testimonials", "homepage");

  const rows = await db
    .select({
      id: testimonials.id,
      authorName: testimonials.authorName,
      authorLocality: testimonials.authorLocality,
      body: testimonials.body,
      isDemo: testimonials.isDemo,
    })
    .from(testimonials)
    .where(eq(testimonials.isActive, true))
    .orderBy(asc(testimonials.sortOrder));

  const hasNonDemo = rows.some((r) => !r.isDemo);
  if (env.NODE_ENV === "production" && !hasNonDemo) {
    return [];
  }

  return hasNonDemo ? rows.filter((r) => !r.isDemo) : rows;
}
