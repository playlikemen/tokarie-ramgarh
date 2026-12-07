import "server-only";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import { products } from "@/server/db/schema/catalog";
import { reviews } from "@/server/db/schema/engagement";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import {
  adminReviewListQuerySchema,
  type AdminReviewListQuery,
  type ModerateReviewInput,
} from "@/server/validators/admin-reviews";

export interface AdminReviewRow {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  userId: string;
  authorName: string;
  verifiedPurchase: boolean;
  rating: number;
  title: string;
  body: string;
  status: "pending" | "approved" | "rejected";
  moderatedAt: Date | null;
  createdAt: Date;
}

export async function listAdminReviews(
  ctx: StaffContext,
  rawQuery: Partial<AdminReviewListQuery>,
) {
  assertCan(ctx, "reviews.moderate");
  const query = adminReviewListQuerySchema.parse(rawQuery);

  const conditions: SQL[] = [];
  if (query.status !== "all") {
    conditions.push(eq(reviews.status, query.status));
  }
  if (query.q && query.q.length > 0) {
    const pattern = `%${query.q}%`;
    const searchCond = or(
      ilike(products.name, pattern),
      ilike(reviews.title, pattern),
      ilike(reviews.body, pattern),
      ilike(userTable.name, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .innerJoin(userTable, eq(reviews.userId, userTable.id))
    .where(where);

  const total = countRow?.total ?? 0;
  const offset = (query.page - 1) * query.pageSize;

  const statusCountsRows = await db
    .select({
      status: reviews.status,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .groupBy(reviews.status);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    all: 0,
  };
  for (const row of statusCountsRows) {
    counts[row.status] = row.count;
    counts.all += row.count;
  }

  const rows = await db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      productName: products.name,
      productSlug: products.slug,
      userId: reviews.userId,
      authorName: userTable.name,
      orderItemId: reviews.orderItemId,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      status: reviews.status,
      moderatedAt: reviews.moderatedAt,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .innerJoin(userTable, eq(reviews.userId, userTable.id))
    .where(where)
    .orderBy(
      sql`case when ${reviews.status} = 'pending' then 0 else 1 end asc`,
      desc(reviews.createdAt),
    )
    .limit(query.pageSize)
    .offset(offset);

  return {
    rows: rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName,
      productSlug: r.productSlug,
      userId: r.userId,
      authorName: r.authorName,
      verifiedPurchase: Boolean(r.orderItemId),
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: r.status,
      moderatedAt: r.moderatedAt,
      createdAt: r.createdAt,
    })) as AdminReviewRow[],
    counts,
    total,
    page: query.page,
    pageSize: query.pageSize,
    statusFilter: query.status,
  };
}

export async function moderateAdminReview(
  ctx: StaffContext,
  input: ModerateReviewInput,
) {
  assertCan(ctx, "reviews.moderate");

  return db.transaction(async (tx) => {
    const [review] = await tx
      .select()
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .for("update")
      .limit(1);

    if (!review) {
      throw AppError.notFound("Review not found.");
    }

    const now = new Date();
    const prevStatus = review.status;

    await tx
      .update(reviews)
      .set({
        status: input.decision,
        moderatedBy: ctx.user.id,
        moderatedAt: now,
        updatedAt: now,
      })
      .where(eq(reviews.id, review.id));

    const [agg] = await tx
      .select({
        ratingCount: sql<number>`count(*)::int`,
        ratingAvg: sql<string>`to_char(coalesce(round(avg(${reviews.rating})::numeric, 1), 0.0), 'FM0.0')`,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.productId, review.productId),
          eq(reviews.status, "approved"),
        ),
      );

    const ratingCount = agg?.ratingCount ?? 0;
    const ratingAvg = agg?.ratingAvg ?? "0.0";

    await tx
      .update(products)
      .set({
        ratingCount,
        ratingAvg,
        updatedAt: now,
      })
      .where(eq(products.id, review.productId));

    await audit(tx, ctx, {
      action:
        input.decision === "approved"
          ? "review.approved"
          : "review.rejected",
      entityType: "review",
      entityId: review.id,
      before: { status: prevStatus },
      after: {
        status: input.decision,
        productId: review.productId,
        ratingCount,
        ratingAvg,
        note: input.note ?? null,
      },
    });

    return {
      reviewId: review.id,
      productId: review.productId,
      status: input.decision,
      ratingCount,
      ratingAvg,
    };
  });
}
