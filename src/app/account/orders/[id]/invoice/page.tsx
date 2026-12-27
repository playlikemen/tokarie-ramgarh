import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { InvoicePrintButton } from "@/components/account/invoice-print-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireUserPage } from "@/server/auth/guards";
import { getCustomerOrderDetail } from "@/server/services/account-orders";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "Order Invoice",
  description: "Printable invoice for your Ramgarh की Tokrie order.",
};

function formatInvoiceDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

async function InvoiceContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([
    params,
    requireUserPage("/account/orders"),
  ]);

  const [detail, store] = await Promise.all([
    getCustomerOrderDetail(user.id, id),
    getStoreSettings(),
  ]);

  if (!detail) {
    notFound();
  }

  const { order, items, paymentInfo } = detail;
  const addr = order.shippingAddress;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
        <Button asChild variant="outline" size="sm">
          <Link href={`/account/orders/${order.id}`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Order</span>
          </Link>
        </Button>
        <InvoicePrintButton />
      </div>

      <article className="space-y-8 rounded-[var(--radius-md)] border border-beige-300 bg-white p-6 text-ink-900 shadow-[var(--shadow-card)] sm:p-10 print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-beige-300 pb-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl text-ink-900">{store.name}</h1>
            <p className="text-sm text-ink-600">{store.tagline}</p>
            {store.address ? (
              <p className="max-w-sm text-xs text-ink-600">{store.address}</p>
            ) : null}
            <p className="text-xs text-ink-600">
              {store.supportEmail}
              {store.supportPhone ? ` · ${store.supportPhone}` : ""}
            </p>
            {store.gstin ? (
              <p className="text-xs font-semibold text-ink-900 tabular-nums">
                GSTIN: {store.gstin}
              </p>
            ) : null}
          </div>

          <div className="space-y-1 text-left sm:text-right">
            <p className="text-eyebrow text-terracotta-600">Order Invoice</p>
            <p className="font-display text-xl text-ink-900">
              {order.orderNumber}
            </p>
            <p className="text-xs text-ink-600">
              Order Date: {formatInvoiceDate(order.placedAt)}
            </p>
            <p className="text-xs text-ink-600 capitalize">
              Status: {order.status.replaceAll("_", " ")}
            </p>
          </div>
        </header>

        <section className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1 text-sm">
            <p className="text-xs font-semibold tracking-[0.04em] text-ink-500 uppercase">
              Billed &amp; Shipped To
            </p>
            <p className="font-semibold text-ink-900">{addr.fullName}</p>
            <p className="text-ink-700">
              {addr.line1}
              {addr.line2 ? `, ${addr.line2}` : ""}
            </p>
            {addr.landmark ? (
              <p className="text-xs text-ink-600">Landmark: {addr.landmark}</p>
            ) : null}
            <p className="text-ink-700">
              {addr.city}, {addr.district}, {addr.state} — {addr.pincode}
            </p>
            <p className="text-xs text-ink-600 tabular-nums">
              Phone: {order.contactPhone} · Email: {order.contactEmail}
            </p>
          </div>

          <div className="space-y-1 text-sm sm:text-right">
            <p className="text-xs font-semibold tracking-[0.04em] text-ink-500 uppercase">
              Payment Information
            </p>
            <p className="font-medium text-ink-900">
              {paymentInfo.method === "cod"
                ? "Cash on Delivery"
                : "Online (Razorpay)"}
            </p>
            <p className="text-xs text-ink-600 capitalize">
              Payment Status: {paymentInfo.status.replaceAll("_", " ")}
            </p>
            {paymentInfo.maskedPaymentRef ? (
              <p className="font-mono text-xs text-ink-600">
                Ref: {paymentInfo.maskedPaymentRef}
              </p>
            ) : null}
          </div>
        </section>

        <section className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-beige-300 bg-beige-200/40 text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                <th className="py-2.5 pr-3 pl-2">#</th>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-3 py-2.5 text-right">Discount</th>
                <th className="py-2.5 pr-2 pl-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-300 tabular-nums">
              {items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-3 pr-3 pl-2 text-ink-600">{idx + 1}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-ink-900">
                      {item.productName}
                    </p>
                    <p className="text-xs text-ink-600">{item.variantName}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-ink-600">
                    {item.sku}
                  </td>
                  <td className="px-3 py-3 text-right">{item.quantity}</td>
                  <td className="px-3 py-3 text-right">
                    {formatINR(item.unitPricePaise, { showZeroDecimals: true })}
                  </td>
                  <td className="px-3 py-3 text-right text-forest-700">
                    {item.lineDiscountPaise > 0
                      ? `-${formatINR(item.lineDiscountPaise, {
                          showZeroDecimals: true,
                        })}`
                      : "—"}
                  </td>
                  <td className="py-3 pr-2 pl-3 text-right font-semibold text-ink-900">
                    {formatINR(item.lineTotalPaise, { showZeroDecimals: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="flex flex-col items-end border-t border-beige-300 pt-5">
          <dl className="w-full max-w-xs space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-ink-700">
              <dt>Items Subtotal</dt>
              <dd>
                {formatINR(order.itemsSubtotalPaise, {
                  showZeroDecimals: true,
                })}
              </dd>
            </div>
            {order.discountPaise > 0 ? (
              <div className="flex justify-between text-forest-700">
                <dt>
                  Coupon Discount
                  {order.couponCode ? ` (${order.couponCode})` : ""}
                </dt>
                <dd>
                  -
                  {formatINR(order.discountPaise, {
                    showZeroDecimals: true,
                  })}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between text-ink-700">
              <dt>Shipping</dt>
              <dd>
                {order.shippingPaise === 0
                  ? "Free"
                  : formatINR(order.shippingPaise, {
                      showZeroDecimals: true,
                    })}
              </dd>
            </div>
            <div className="flex justify-between border-t border-beige-300 pt-2 text-base font-bold text-ink-900">
              <dt>Grand Total</dt>
              <dd>
                {formatINR(order.totalPaise, { showZeroDecimals: true })}
              </dd>
            </div>
          </dl>
        </section>

        <footer className="border-t border-beige-300 pt-4 text-xs text-ink-600">
          <p className="font-medium text-ink-700">
            Prices are inclusive of applicable taxes.
          </p>
          <p className="mt-1">
            This is a computer-generated order invoice from {store.name}.
          </p>
        </footer>
      </article>
    </div>
  );
}

export default function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-[520px] w-full" />
        </div>
      }
    >
      <InvoiceContent params={params} />
    </Suspense>
  );
}
