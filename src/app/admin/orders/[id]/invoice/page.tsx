import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { PrintInvoiceButton } from "@/components/admin/orders/order-detail-client";
import { TableSkeleton } from "@/components/shared/skeletons";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/money";
import { requireStaffPage } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { can } from "@/server/rbac/can";
import { getAdminOrderDetail } from "@/server/services/admin-orders";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "Order Invoice · Admin",
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});

async function AdminOrderInvoiceContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "orders.read")) {
    notFound();
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let detail: Awaited<ReturnType<typeof getAdminOrderDetail>>;
  try {
    detail = await getAdminOrderDetail(ctx, id);
  } catch (err) {
    if (
      err instanceof AppError &&
      (err.code === "NOT_FOUND" || err.code === "FORBIDDEN")
    ) {
      notFound();
    }
    throw err;
  }

  const store = await getStoreSettings();
  const { order, items } = detail;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/orders/${order.id}`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Order
          </Link>
        </Button>
        <PrintInvoiceButton />
      </div>

      <article className="space-y-6 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
        {/* Store & Invoice header */}
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-beige-300 pb-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl text-forest-800">
              {store.name}
            </h1>
            <p className="text-xs text-ink-600">{store.tagline}</p>
            {store.address ? (
              <p className="max-w-xs text-xs text-ink-700">{store.address}</p>
            ) : null}
            {store.gstin ? (
              <p className="text-xs font-medium text-ink-800">
                GSTIN: {store.gstin}
              </p>
            ) : null}
          </div>

          <div className="space-y-1 text-left sm:text-right">
            <p className="text-eyebrow text-ink-500">Order Invoice</p>
            <p className="font-display text-xl text-ink-900">
              {order.orderNumber}
            </p>
            <p className="text-xs text-ink-600 tabular-nums">
              Date: {dateFormatter.format(order.placedAt)}
            </p>
            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              <StatusBadge status={order.status} />
              <StatusBadge status={order.paymentStatus} />
            </div>
          </div>
        </header>

        {/* Billing / Shipping */}
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-1 text-xs leading-relaxed text-ink-700">
            <h2 className="text-xs font-semibold tracking-[0.04em] text-ink-500 uppercase">
              Ship To
            </h2>
            <p className="font-semibold text-ink-900">
              {order.shippingAddress.fullName}
            </p>
            <p>{order.shippingAddress.line1}</p>
            {order.shippingAddress.line2 ? (
              <p>{order.shippingAddress.line2}</p>
            ) : null}
            {order.shippingAddress.landmark ? (
              <p>Landmark: {order.shippingAddress.landmark}</p>
            ) : null}
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.district},{" "}
              {order.shippingAddress.state} –{" "}
              <span className="tabular-nums">
                {order.shippingAddress.pincode}
              </span>
            </p>
            <p className="tabular-nums">Phone: {order.shippingAddress.phone}</p>
          </div>

          <div className="space-y-1 text-xs leading-relaxed text-ink-700 sm:text-right">
            <h2 className="text-xs font-semibold tracking-[0.04em] text-ink-500 uppercase">
              Customer & Payment
            </h2>
            <p className="font-semibold text-ink-900">{order.contactName}</p>
            <p>{order.contactEmail}</p>
            <p className="tabular-nums">{order.contactPhone}</p>
            <p className="pt-1">
              Method:{" "}
              <strong className="text-ink-900">
                {order.paymentMethod === "cod"
                  ? "Cash on Delivery"
                  : "Online (Razorpay)"}
              </strong>
            </p>
            {order.courierName ? (
              <p>
                Courier: {order.courierName}
                {order.trackingNumber ? ` (${order.trackingNumber})` : ""}
              </p>
            ) : null}
          </div>
        </section>

        {/* Line items table */}
        <section className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="border-y border-beige-300 bg-beige-200/60 text-xs font-semibold tracking-[0.04em] text-ink-700 uppercase">
              <tr>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-3 py-2.5 text-right">Discount</th>
                <th className="px-3 py-2.5 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-300">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-ink-900">
                      {item.productName}
                    </p>
                    <p className="text-xs text-ink-600">{item.variantName}</p>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-ink-600">
                    {item.sku}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatINR(item.unitPricePaise)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {item.lineDiscountPaise > 0
                      ? `-${formatINR(item.lineDiscountPaise)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-ink-900 tabular-nums">
                    {formatINR(item.lineTotalPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Totals */}
        <section className="flex justify-end border-t border-beige-300 pt-4">
          <div className="w-full max-w-xs space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between text-ink-600">
              <span>Items Subtotal</span>
              <span>{formatINR(order.itemsSubtotalPaise)}</span>
            </div>
            {order.discountPaise > 0 ? (
              <div className="flex justify-between text-forest-700">
                <span>
                  Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                </span>
                <span>-{formatINR(order.discountPaise)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-ink-600">
              <span>Shipping</span>
              <span>
                {order.shippingPaise === 0
                  ? "Free"
                  : formatINR(order.shippingPaise)}
              </span>
            </div>
            <div className="flex justify-between border-t border-beige-300 pt-2 text-base font-semibold text-ink-900">
              <span>Grand Total</span>
              <span>{formatINR(order.totalPaise)}</span>
            </div>
            {detail.refundedTotalPaise > 0 ? (
              <div className="flex justify-between text-xs text-danger-600">
                <span>Refunded Amount</span>
                <span>-{formatINR(detail.refundedTotalPaise)}</span>
              </div>
            ) : null}
          </div>
        </section>

        <footer className="border-t border-beige-300 pt-4 text-xs text-ink-600">
          <p>
            Need help with this order? Contact{" "}
            <strong className="text-ink-900">{store.supportEmail}</strong>
            {store.supportPhone ? ` · ${store.supportPhone}` : ""}
          </p>
        </footer>
      </article>
    </div>
  );
}

export default function AdminOrderInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={4} />}>
      <AdminOrderInvoiceContent params={params} />
    </Suspense>
  );
}
