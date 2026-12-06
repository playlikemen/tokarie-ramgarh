import { pgEnum } from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum("user_status", ["active", "suspended"]);

export const localityTypeEnum = pgEnum("locality_type", [
  "block",
  "town",
  "village",
  "locality",
]);

export const productStatusEnum = pgEnum("product_status", [
  "draft",
  "active",
  "archived",
]);

export const sellerStatusEnum = pgEnum("seller_status", [
  "pending",
  "active",
  "inactive",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "unverified",
  "verified",
  "rejected",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending",
  "approved",
  "rejected",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "placed",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancellation_requested",
  "cancelled",
  "return_requested",
  "returned",
  "refund_initiated",
  "refunded",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "razorpay",
  "cod",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "authorized",
  "captured",
  "failed",
  "refunded",
  "partially_refunded",
]);

export const orderPaymentStatusEnum = pgEnum("order_payment_status", [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
]);

export const refundStatusEnum = pgEnum("refund_status", [
  "initiated",
  "processed",
  "failed",
]);

export const couponTypeEnum = pgEnum("coupon_type", ["percentage", "fixed"]);

export const couponScopeEnum = pgEnum("coupon_scope", [
  "all",
  "products",
  "categories",
]);

export const inventoryReasonEnum = pgEnum("inventory_reason", [
  "initial",
  "restock",
  "adjustment",
  "damage",
  "return",
  "order_reserved",
  "order_released",
  "order_committed",
  "order_cancelled",
]);

export const reviewStatusEnum = pgEnum("review_status", [
  "pending",
  "approved",
  "rejected",
]);

export const bannerPlacementEnum = pgEnum("banner_placement", [
  "hero",
  "promo_strip",
  "category_top",
  "homepage_mid",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "account_created",
  "order_placed",
  "payment_success",
  "payment_failed",
  "order_confirmed",
  "order_packed",
  "order_shipped",
  "order_out_for_delivery",
  "order_delivered",
  "order_cancelled",
  "refund_initiated",
  "refund_completed",
  "return_update",
  "system",
]);

export const notificationChannelEnum = pgEnum("notification_channel", [
  "in_app",
  "email",
  "sms",
  "whatsapp",
]);

export const deliveryStatusEnum = pgEnum("delivery_status", [
  "queued",
  "sent",
  "failed",
  "skipped",
]);

export const actorTypeEnum = pgEnum("actor_type", [
  "customer",
  "staff",
  "system",
  "gateway",
]);

export const slugEntityTypeEnum = pgEnum("slug_entity_type", [
  "product",
  "category",
  "seller",
  "locality",
]);
