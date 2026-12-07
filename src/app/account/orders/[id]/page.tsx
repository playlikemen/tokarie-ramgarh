import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, FileText, MapPin, Truck } from "lucide-react";
import {
  CopyTrackingButton,
  OrderActions,
} from "@/components/account/order-actions";
import { OrderTimeline } from "@/components/account/order-timeline";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireUserPage } from "@/server/auth/guards";
import { features } from "@/server/config";
import { getCustomerOrderDetail } from "@/server/services/account-orders";

export const metadata: Metadata = {
  title: "Order Details",
  description: "Track your order status, shipment details, and payment info.",
};

function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function formatDateOnly(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function isSafeHttpUrl(url: string | null): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

async function OrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([
    params,
    requireUserPage("/account/orders"),
  ]);

  const detail = await getCustomerOrderDetail(user.id, id);
  if (!detail) {
    notFound();
  }

  const { order, items, history, paymentInfo, refunds, actions } = detail;
  const addr = order.shippingAddress;
  const hasShipmentDetails = Boolean(
    order.courierName ||
      order.trackingNumber ||
      order.trackingUrl ||
      order.expectedDeliveryDate ||
      order.deliveryNotes,
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Orders", href: "/account/orders" },
          { label: order.orderNumber },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige-300 pb-5">
        <div className="space-y-1.5">
          <p className="text-eyebrow text-terracotta-600">Order Tracking</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-h1 text-ink-900">{order.orderNumber}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-sm text-ink-600">
            Placed on {formatDateTime(order.placedAt)}
          </p>
        </div>

        <Button asChild variant="outline">
          <Link href={`/account/orders/${order.id}/invoice`}>
            <FileText className="size-4" aria-hidden="true" />
            <span>View / Print Invoice</span>
          </Link>
        </Button>
      </div>

      <OrderActions
        orderId={order.id}
        orderNumber={order.orderNumber}
        totalPaise={order.totalPaise}
        canDirectCancel={actions.canDirectCancel}
        canRequestCancel={actions.canRequestCancel}
        canRequestReturn={actions.canRequestReturn}
        returnWindowDays={actions.returnWindowDays}
        returnWindowDeadlineIso={
          actions.returnWindowDeadline
            ? actions.returnWindowDeadline.toISOString()
            : null
        }
        canRetryPayment={actions.canRetryPayment}
        canSwitchToCod={actions.canSwitchToCod}
        onlinePaymentsEnabled={features.onlinePayments}
      />

      {order.status === "delivered" && !actions.canRequestReturn ? (
        <p className="text-xs text-ink-600">
          The {actions.returnWindowDays}-day return window for this order has
          closed.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <section className="space-y-5 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7">
          <h2 className="font-display text-xl text-ink-900">
            Status &amp; Timeline
          </h2>
          <OrderTimeline currentStatus={order.status} history={history} />
        </section>

        <div className="space-y-6 lg:col-span-5">
          {hasShipmentDetails ? (
            <section className="space-y-3 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2">
                <Truck
                  className="size-4 text-forest-700"
                  aria-hidden="true"
                />
                <h2 className="font-display text-lg text-ink-900">
                  Shipment &amp; Delivery
                </h2>
              </div>

              <dl className="space-y-2 text-sm">
                {order.courierName ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-600">Courier</dt>
                    <dd className="font-medium text-ink-900">
                      {order.courierName}
                    </dd>
                  </div>
                ) : null}

                {order.trackingNumber ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-ink-600">Tracking ID</dt>
                    <dd className="flex items-center gap-2 font-mono text-xs font-semibold text-ink-900">
                      <span>{order.trackingNumber}</span>
                      <CopyTrackingButton trackingNumber={order.trackingNumber} />
                    </dd>
                  </div>
                ) : null}

                {isSafeHttpUrl(order.trackingUrl) ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-600">Tracking Link</dt>
                    <dd>
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-forest-700 hover:underline underline-offset-4"
                      >
                        <span>Track on courier site</span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                ) : null}

                {order.expectedDeliveryDate ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-600">Expected Delivery</dt>
                    <dd className="font-medium text-ink-900 tabular-nums">
                      {formatDateOnly(order.expectedDeliveryDate)}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {order.deliveryNotes ? (
                <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 p-3 text-xs text-ink-800">
                  <span className="font-semibold">Delivery note: </span>
                  {order.deliveryNotes}
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="space-y-3 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <MapPin
                className="size-4 text-terracotta-600"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg text-ink-900">
                Delivery Address
              </h2>
            </div>

            <div className="space-y-1 text-sm text-ink-700">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-ink-900">{addr.fullName}</p>
                <Badge variant="outline">{addr.label}</Badge>
              </div>
              <p>
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ""}
              </p>
              {addr.landmark ? (
                <p className="text-xs text-ink-600">
                  Landmark: {addr.landmark}
                </p>
              ) : null}
              <p>
                {addr.city}, {addr.district}, {addr.state} —{" "}
                <strong className="font-semibold tabular-nums">
                  {addr.pincode}
                </strong>
              </p>
              <p className="text-xs text-ink-600 tabular-nums">
                Phone: {addr.phone}
              </p>
              {order.deliveryInstructions ? (
                <p className="pt-1 text-xs text-ink-600">
                  Instructions: {order.deliveryInstructions}
                </p>
              ) : null}
            </div>
          </section>

          <section className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-lg text-ink-900">
              Payment &amp; Totals
            </h2>

            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-600">Method</dt>
                <dd className="font-medium text-ink-900">
                  {paymentInfo.method === "cod"
                    ? "Cash on Delivery"
                    : "Online (Razorpay)"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-600">Payment Status</dt>
                <dd>
                  <StatusBadge status={paymentInfo.status} />
                </dd>
              </div>

              {paymentInfo.maskedPaymentRef ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-600">Payment Ref</dt>
                  <dd className="font-mono text-xs text-ink-900">
                    {paymentInfo.maskedPaymentRef}
                  </dd>
                </div>
              ) : null}

              {paymentInfo.capturedAt ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-600">Captured At</dt>
                  <dd className="text-xs text-ink-700 tabular-nums">
                    {formatDateTime(paymentInfo.capturedAt)}
                  </dd>
                </div>
              ) : null}

              {paymentInfo.failureReason ? (
                <div className="rounded-[var(--radius-sm)] bg-danger-100 p-2.5 text-xs text-danger-600">
                  {paymentInfo.failureReason}
                </div>
              ) : null}
            </dl>

            <div className="space-y-2 border-t border-beige-300 pt-3 text-sm tabular-nums">
              <div className="flex justify-between text-ink-700">
                <span>Items Subtotal</span>
                <span>{formatINR(order.itemsSubtotalPaise)}</span>
              </div>
              {order.discountPaise > 0 ? (
                <div className="flex justify-between text-forest-700">
                  <span>
                    Discount
                    {order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span>-{formatINR(order.discountPaise)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-ink-700">
                <span>Shipping</span>
                <span>
                  {order.shippingPaise === 0
                    ? "Free"
                    : formatINR(order.shippingPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-beige-300 pt-2 font-bold text-ink-900">
                <span>Order Total</span>
                <Price pricePaise={order.totalPaise} size="md" />
              </div>
            </div>

            {refunds.length > 0 ? (
              <div className="space-y-2 border-t border-beige-300 pt-3">
                <p className="text-xs font-semibold text-ink-600 uppercase">
                  Refunds
                </p>
                {refunds.map((refund) => (
                  <div
                    key={refund.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink-900 tabular-nums">
                        {formatINR(refund.amountPaise)}
                      </p>
                      <p className="text-ink-600">{refund.reason}</p>
                    </div>
                    <StatusBadge status={refund.status} />
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <section className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6">
        <h2 className="font-display text-xl text-ink-900">
          Items in this Order ({items.reduce((s, i) => s + i.quantity, 0)})
        </h2>

        <div className="divide-y divide-beige-300">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
                  <Image
                    src={
                      item.imageUrl ?? "/images/placeholders/basket-weave.svg"
                    }
                    alt={item.productName}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>

                <div className="space-y-1">
                  <p className="font-semibold text-ink-900">
                    {item.productName}
                  </p>
                  <p className="text-xs text-ink-600">
                    {item.variantName} · SKU {item.sku} · Qty {item.quantity}
                  </p>
                  <p className="text-xs text-ink-600 tabular-nums">
                    Unit price: {formatINR(item.unitPricePaise)}
                    {item.lineDiscountPaise > 0
                      ? ` · Discount: -${formatINR(item.lineDiscountPaise)}`
                      : ""}
                  </p>
                </div>
              </div>

              <Price
                pricePaise={item.lineTotalPaise}
                size="md"
                className="sm:justify-end"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-1/2" />
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 w-full lg:col-span-7" />
            <Skeleton className="h-96 w-full lg:col-span-5" />
          </div>
        </div>
      }
    >
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
