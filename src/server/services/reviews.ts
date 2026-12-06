import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { products, sellers } from "@/server/db/schema/catalog";
import { reviews } from "@/server/db/schema/engagement";
import { orderItems, orders } from "@/server/db/schema/orders";
import { AppError } from "@/server/errors";
import type { CreateReviewInput } from "@/server/validators/reviews";

export interface ReviewEligibility {
  alreadyReviewed: boolean;
  existingStatus: "pending" | "approved" | "rejected" | null;
  verifiedPurchase: boolean;
}

export async function getUserReviewEligibility(
  userId: string,
  productId: string,
): Promise<ReviewEligibility> {
  const [existing] = await db
    .select({ status: reviews.status })
    .from(reviews)
    .where(
      and(eq(reviews.productId, productId), eq(reviews.userId, userId)),
    )
    .limit(1);

  const [deliveredItem] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.status, "delivered"),
        eq(orderItems.productId, productId),
      ),
    )
    .orderBy(desc(orders.deliveredAt))
    .limit(1);

  return {
    alreadyReviewed: Boolean(existing),
    existingStatus: existing?.status ?? null,
    verifiedPurchase: Boolean(deliveredItem),
  };
}

export async function submitProductReview(
  userId: string,
  input: CreateReviewInput,
): Promise<{
  reviewId: string;
  verifiedPurchase: boolean;
  status: "pending";
}> {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.id, input.productId),
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
      ),
    )
    .limit(1);

  if (!product) {
    throw AppError.notFound("Product not found.");
  }

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(
      and(eq(reviews.productId, input.productId), eq(reviews.userId, userId)),
    )
    .limit(1);

  if (existing) {
    throw AppError.conflict("You have already submitted a review for this product.");
  }

  const [deliveredItem] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.status, "delivered"),
        eq(orderItems.productId, input.productId),
      ),
    )
    .orderBy(desc(orders.deliveredAt))
    .limit(1);

  const [inserted] = await db
    .insert(reviews)
    .values({
      productId: input.productId,
      userId,
      orderItemId: deliveredItem?.id ?? null,
      rating: input.rating,
      title: input.title,
      body: input.body,
      status: "pending",
    })
    .returning({ id: reviews.id });

  if (!inserted) {
    throw new Error("Failed to save review.");
  }

  return {
    reviewId: inserted.id,
    verifiedPurchase: Boolean(deliveredItem),
    status: "pending",
  };
}
