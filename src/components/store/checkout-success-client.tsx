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
    <div className="mx-auto max-w-2xl space-y-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex items-start gap-4">
        {isFailed ? (
          <XCircle className="mt-1 size-8 shrink-0 text-danger" aria-hidden="true" />
        ) : isWaitingGateway ? (
          <Clock className="mt-1 size-8 shrink-0 text-warning" aria-hidden="true" />
        ) : (
          <CheckCircle2
            className="mt-1 size-8 shrink-0 text-forest-700"
            aria-hidden="true"
          />
        )}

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

      <div className="divide-y divide-beige-300 rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/30 px-4">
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
        <div className="flex items-center justify-between py-3 text-sm font-bold text-ink-900">
          <span>Order Total</span>
          <Price pricePaise={order.totalPaise} size="md" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="primary">
          <Link href={`/account/orders/${order.id}`}>View Order Details</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/shop">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
