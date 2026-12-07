import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ReviewsModerator,
  type SerializedAdminReview,
} from "@/components/admin/reviews/reviews-moderator";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminReviews } from "@/server/services/admin-reviews";
import { adminReviewListQuerySchema } from "@/server/validators/admin-reviews";

export const metadata: Metadata = {
  title: "Admin Reviews Moderation",
};

function firstString(
  val: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

async function AdminReviewsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "reviews.moderate")) {
    notFound();
  }

  const sp = await searchParams;
  const parsed = adminReviewListQuerySchema.safeParse({
    status: firstString(sp.status) || "pending",
    q: firstString(sp.q) || undefined,
    page: firstString(sp.page) || 1,
    pageSize: firstString(sp.pageSize) || 20,
  });

  const query = parsed.success
    ? parsed.data
    : adminReviewListQuerySchema.parse({});

  const result = await listAdminReviews(ctx, query);

  const serializedRows: SerializedAdminReview[] = result.rows.map((r) => ({
    ...r,
    moderatedAt: r.moderatedAt ? r.moderatedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <ReviewsModerator
      rows={serializedRows}
      counts={result.counts}
      statusFilter={result.statusFilter}
      q={query.q ?? ""}
      total={result.total}
      page={result.page}
      pageSize={result.pageSize}
    />
  );
}

export default function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={4} />}>
      <AdminReviewsContent searchParams={searchParams} />
    </Suspense>
  );
}
