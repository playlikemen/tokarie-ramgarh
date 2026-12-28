import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { env } from "@/env";
import { toSafeCsvCell } from "@/lib/csv";
import {
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "@/server/payments/razorpay";
import { ORDER_TRANSITIONS } from "@/server/services/order-status";
import { sanitizeNextPath } from "@/server/validators/account";
import { addToCartSchema } from "@/server/validators/cart";
import { externalBuyLinkInputSchema } from "@/server/validators/admin-catalog";
import { placeOrderSchema } from "@/server/validators/checkout";
import { createReviewSchema } from "@/server/validators/reviews";

describe("Security validators & transition table unit tests", () => {
  it("enforces order transition table actors and prevents illegal jumps", () => {
    const placed = ORDER_TRANSITIONS.placed;
    expect(placed.some((r) => r.to === "confirmed" && r.actors.includes("staff"))).toBe(true);
    expect(placed.some((r) => r.to === "delivered")).toBe(false);
    expect(ORDER_TRANSITIONS.delivered.some((r) => r.to === "return_requested" && r.actors.includes("customer"))).toBe(true);
    expect(ORDER_TRANSITIONS.refunded).toEqual([]);
  });

  it("verifies Razorpay payment & webhook signatures with timing-safe comparison", () => {
    const mutableEnv = env as Record<string, string | undefined>;
    const prevKey = mutableEnv.RAZORPAY_KEY_SECRET;
    const prevWebhook = mutableEnv.RAZORPAY_WEBHOOK_SECRET;
    mutableEnv.RAZORPAY_KEY_SECRET = "rzp_unit_secret";
    mutableEnv.RAZORPAY_WEBHOOK_SECRET = "rzp_unit_wh";

    try {
      const orderId = "order_ABC";
      const payId = "pay_XYZ";
      const validSig = createHmac("sha256", "rzp_unit_secret")
        .update(`${orderId}|${payId}`)
        .digest("hex");

      expect(
        verifyPaymentSignature({
          razorpayOrderId: orderId,
          razorpayPaymentId: payId,
          razorpaySignature: validSig,
        }),
      ).toBe(true);
      expect(
        verifyPaymentSignature({
          razorpayOrderId: orderId,
          razorpayPaymentId: payId,
          razorpaySignature: "short",
        }),
      ).toBe(false);

      const raw = JSON.stringify({ event: "payment.captured" });
      const whSig = createHmac("sha256", "rzp_unit_wh").update(raw).digest("hex");
      expect(verifyWebhookSignature(raw, whSig)).toBe(true);
      expect(verifyWebhookSignature(raw, null)).toBe(false);
    } finally {
      mutableEnv.RAZORPAY_KEY_SECRET = prevKey;
      mutableEnv.RAZORPAY_WEBHOOK_SECRET = prevWebhook;
    }
  });

  it("blocks open redirects in sanitizeNextPath", () => {
    expect(sanitizeNextPath("/account/orders")).toBe("/account/orders");
    expect(sanitizeNextPath("//evil.example")).toBe("/account");
    expect(sanitizeNextPath("https://evil.example")).toBe("/account");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/account");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/account");
    expect(sanitizeNextPath("/\t/evil.example")).toBe("/account");
    expect(sanitizeNextPath("/\n/evil.example")).toBe("/account");
    expect(sanitizeNextPath("/products?q=1#top")).toBe("/products?q=1#top");
  });

  it("escapes CSV formula injection prefixes", () => {
    expect(toSafeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(toSafeCsvCell("+1+1")).toBe("'+1+1");
    expect(toSafeCsvCell("-2+3")).toBe("'-2+3");
    expect(toSafeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(toSafeCsvCell("Normal Order Note")).toBe("Normal Order Note");
  });

  it("rejects unknown extra fields across strict Zod schemas", () => {
    expect(
      addToCartSchema.safeParse({
        variantId: "11111111-1111-4111-8111-111111111111",
        quantity: 1,
        unitPricePaise: 1,
      }).success,
    ).toBe(false);

    expect(
      placeOrderSchema.safeParse({
        idempotencyKey: "11111111-1111-4111-8111-111111111111",
        addressId: "11111111-1111-4111-8111-111111111112",
        paymentMethod: "cod",
        totalPaise: 0,
      }).success,
    ).toBe(false);

    const baseOrder = {
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
      addressId: "11111111-1111-4111-8111-111111111112",
      paymentMethod: "cod" as const,
    };
    expect(
      placeOrderSchema.safeParse({ ...baseOrder, expectedTotalPaise: 49900 })
        .success,
    ).toBe(true);
    expect(placeOrderSchema.safeParse(baseOrder).success).toBe(true);
    expect(
      placeOrderSchema.safeParse({ ...baseOrder, expectedTotalPaise: -1 })
        .success,
    ).toBe(false);
    expect(
      placeOrderSchema.safeParse({ ...baseOrder, expectedTotalPaise: 10.5 })
        .success,
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        productId: "11111111-1111-4111-8111-111111111111",
        rating: 5,
        title: "Great",
        body: "Very nice packaging and quality item.",
        status: "approved",
      }).success,
    ).toBe(false);
  });

  it("validates external marketplace buy links and rejects unsafe URLs", () => {
    expect(
      externalBuyLinkInputSchema.safeParse({
        platform: "Amazon",
        url: "https://www.amazon.in/dp/B0DEMO1234",
      }).success,
    ).toBe(true);

    expect(
      externalBuyLinkInputSchema.safeParse({
        platform: "Flipkart",
        url: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      externalBuyLinkInputSchema.safeParse({
        platform: "",
        url: "https://www.meesho.com/item",
      }).success,
    ).toBe(false);
  });
});
