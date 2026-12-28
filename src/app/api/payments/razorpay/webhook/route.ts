import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/server/db/client";
import { webhookEvents } from "@/server/db/schema/payments";
import { log } from "@/server/log";
import {
  markPaymentCaptured,
  markPaymentFailed,
  markRefundFailed,
  markRefundProcessed,
  verifyWebhookSignature,
} from "@/server/payments/razorpay";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        method?: string;
        fee?: number;
        acquirer_data?: {
          rrn?: string;
          upi_transaction_id?: string;
          bank_transaction_id?: string;
          auth_code?: string;
        };
        error_code?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
      };
    };
  };
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    log.warn("razorpay.webhook.invalid_signature");
    return NextResponse.json(
      { ok: false, error: "Invalid webhook signature" },
      { status: 401 },
    );
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON payload" },
      { status: 400 },
    );
  }

  const eventType = parsed.event ?? "unknown";
  const headerEventId = req.headers.get("x-razorpay-event-id");
  const fallbackHash = createHash("sha256").update(rawBody).digest("hex");
  const eventId = headerEventId || fallbackHash;

  const inserted = await db
    .insert(webhookEvents)
    .values({
      provider: "razorpay",
      eventId,
      eventType,
      payload: parsed as Record<string, unknown>,
    })
    .onConflictDoNothing({
      target: [webhookEvents.provider, webhookEvents.eventId],
    })
    .returning({ id: webhookEvents.id });

  let eventRowId: string;
  if (inserted[0]) {
    eventRowId = inserted[0].id;
  } else {
    // A row without processedAt is a delivery that failed earlier; Razorpay's
    // retry must reprocess it (handlers below are idempotent).
    const [existing] = await db
      .select({ id: webhookEvents.id, processedAt: webhookEvents.processedAt })
      .from(webhookEvents)
      .where(
        and(
          eq(webhookEvents.provider, "razorpay"),
          eq(webhookEvents.eventId, eventId),
        ),
      )
      .limit(1);
    if (!existing || existing.processedAt) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }
    eventRowId = existing.id;
  }

  try {
    const paymentEntity = parsed.payload?.payment?.entity;

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const rzOrderId =
        paymentEntity?.order_id ?? parsed.payload?.order?.entity?.id;
      const rzPaymentId = paymentEntity?.id;
      const amountPaise =
        paymentEntity?.amount ?? parsed.payload?.order?.entity?.amount;

      if (rzOrderId && rzPaymentId) {
        const acq = paymentEntity?.acquirer_data;
        const utr =
          acq?.rrn ||
          acq?.upi_transaction_id ||
          acq?.bank_transaction_id ||
          acq?.auth_code ||
          null;
        await markPaymentCaptured({
          razorpayOrderId: rzOrderId,
          razorpayPaymentId: rzPaymentId,
          amountPaise,
          gatewayMethod: paymentEntity?.method ?? null,
          utrReference: utr,
          gatewayFeePaise:
            typeof paymentEntity?.fee === "number" ? paymentEntity.fee : undefined,
          rawPayload: parsed as Record<string, unknown>,
        });
      }
    } else if (eventType === "payment.failed") {
      if (paymentEntity?.order_id) {
        await markPaymentFailed({
          razorpayOrderId: paymentEntity.order_id,
          razorpayPaymentId: paymentEntity.id,
          failureCode: paymentEntity.error_code,
          failureReason: paymentEntity.error_description,
          rawPayload: parsed as Record<string, unknown>,
        });
      }
    } else if (
      eventType === "refund.processed" ||
      eventType === "refund.failed"
    ) {
      const refundEntity = parsed.payload?.refund?.entity;
      if (refundEntity?.id) {
        if (eventType === "refund.processed") {
          await markRefundProcessed({
            razorpayRefundId: refundEntity.id,
            razorpayPaymentId: refundEntity.payment_id ?? null,
            amountPaise: refundEntity.amount,
          });
        } else {
          await markRefundFailed({ razorpayRefundId: refundEntity.id });
        }
      }
    }

    await db
      .update(webhookEvents)
      .set({ processedAt: new Date(), error: null })
      .where(eq(webhookEvents.id, eventRowId));

    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await db
      .update(webhookEvents)
      .set({ error: msg })
      .where(eq(webhookEvents.id, eventRowId));

    log.error("razorpay.webhook.processing_failed", {
      eventId,
      eventType,
      error: msg,
    });

    return NextResponse.json(
      { ok: false, error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
