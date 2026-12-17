"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Price } from "@/components/shared/price";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pollCheckoutSuccessAction } from "@/server/actions/checkout";

interface CheckoutSuccessClientProps {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentMethod: "cod" | "razorpay";
    paymentStatus: string;
    totalPaise: number;
    items: Array<{
      id: string;
      productName: string;
      variantName: string;
      quantity: number;
      lineTotalPaise: number;
    }>;
  };
}

export function CheckoutSuccessClient({ order }: CheckoutSuccessClientProps) {
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [status, setStatus] = useState(order.status);

  const isWaitingGateway =
    order.paymentMethod === "razorpay" &&
    paymentStatus === "pending" &&
    status === "placed";

  useEffect(() => {
    if (!isWaitingGateway) return;
    let cancelled = false;
    let attempts = 0;

    const timer = window.setInterval(async () => {
      attempts += 1;
      if (attempts > 10 || cancelled) {
        window.clearInterval(timer);
        return;
      }

      const res = await pollCheckoutSuccessAction({
        orderNumber: order.orderNumber,
      });
      if (res.ok && !cancelled) {
        setPaymentStatus(res.data.paymentStatus);
        setStatus(res.data.status);
        if (res.data.paymentStatus !== "pending") {
          window.clearInterval(timer);
        }
      }
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isWaitingGateway, order.orderNumber]);

  const isPaid = paymentStatus === "paid";
  const isCodPlaced = order.paymentMethod === "cod" && status !== "cancelled";
  const isFailed = paymentStatus === "failed" || status === "cancelled";

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-[24px] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div
          className={
            isFailed
              ? "inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger ring-4 ring-danger/5"
              : isWaitingGateway
                ? "inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning ring-4 ring-warning/10"
                : "inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-forest-100 text-forest-700 ring-4 ring-forest-100/50"
          }
          aria-hidden="true"
        >
          {isFailed ? (
            <XCircle className="size-7" aria-hidden="true" />
          ) : isWaitingGateway ? (
            <Clock className="size-7" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-7" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-eyebrow text-terracotta-600">
            Order {order.orderNumber}
          </p>
          <h1 className="text-h2 text-ink-900">
            {isFailed
              ? "Payment did not complete"
              : isWaitingGateway
                ? "Waiting for payment confirmation..."
                : isPaid
                  ? "Payment confirmed & order received"
                  : "Order placed with Cash on Delivery"}
          </h1>
          <p className="text-sm text-ink-600">
            {isFailed
              ? "Your payment was not captured or the reservation expired."
              : isWaitingGateway
                ? "We are confirming your payment with Razorpay. This checks automatically for up to 30 seconds."
                : isCodPlaced
                  ? "Pay in cash or UPI upon delivery. You can track status updates in your order history."
                  : "Thank you for supporting Ramgarh makers."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">
          Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}
        </Badge>
        <Badge variant={isPaid ? "verified" : isFailed ? "danger" : "warning"}>
          Payment status: {paymentStatus}
        </Badge>
      </div>

      <div className="divide-y divide-beige-300 rounded-[18px] border border-beige-300 bg-beige-200/35 px-4 sm:px-5">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-4 py-3 text-sm"
          >
            <div>
              <p className="font-semibold text-ink-900">{item.productName}</p>
              <p className="text-xs text-ink-600">
                {item.variantName} × {item.quantity}
              </p>
            </div>
            <Price pricePaise={item.lineTotalPaise} size="sm" />
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-dashed border-beige-300 py-3.5 text-sm font-bold text-ink-900">
          <span>Order Total</span>
          <Price pricePaise={order.totalPaise} size="md" className="text-terracotta-700" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="primary" className="rounded-full bg-terracotta-600 px-6 text-cream-50 hover:bg-terracotta-700">
          <Link href={`/account/orders/${order.id}`}>View Order Details</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full px-6">
          <Link href="/shop">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
