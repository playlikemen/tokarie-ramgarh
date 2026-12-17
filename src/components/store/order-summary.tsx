import { formatINR } from "@/lib/money";
import type { QuoteResult } from "@/server/services/pricing";

interface OrderSummaryProps {
  quote: QuoteResult;
  title?: string;
}

export function OrderSummary({
  quote,
  title = "Order Summary",
}: OrderSummaryProps) {
  const netMerchandise = Math.max(
    0,
    quote.itemsSubtotalPaise - quote.discountPaise,
  );
  const amountForFreeShipping = Math.max(
    0,
    quote.freeShippingThresholdPaise - netMerchandise,
  );

  return (
    <div className="space-y-4 rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
      <h2 className="font-display text-xl text-ink-900">{title}</h2>

      <dl className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between text-ink-700">
          <dt>Items subtotal</dt>
          <dd className="font-medium text-ink-900 tabular-nums">
            {formatINR(quote.itemsSubtotalPaise)}
          </dd>
        </div>

        {quote.discountPaise > 0 ? (
          <div className="flex items-center justify-between text-forest-700">
            <dt>
              Coupon discount
              {quote.coupon ? ` (${quote.coupon.code})` : ""}
            </dt>
            <dd className="font-semibold tabular-nums">
              −{formatINR(quote.discountPaise)}
            </dd>
          </div>
        ) : null}

        <div className="flex items-center justify-between text-ink-700">
          <dt>Shipping</dt>
          <dd className="font-medium text-ink-900 tabular-nums">
            {quote.lines.length === 0
              ? formatINR(0)
              : quote.shippingPaise === 0
                ? "Free"
                : formatINR(quote.shippingPaise)}
          </dd>
        </div>

        {quote.etaMinDays !== null && quote.etaMaxDays !== null ? (
          <div className="flex items-center justify-between text-xs text-ink-600">
            <dt>Estimated delivery</dt>
            <dd>
              {quote.etaMinDays}–{quote.etaMaxDays} business days
            </dd>
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-dashed border-beige-300 pt-3 text-base font-bold text-ink-900">
          <dt>Total</dt>
          <dd className="text-terracotta-700 tabular-nums">{formatINR(quote.totalPaise)}</dd>
        </div>
      </dl>

      {quote.lines.length > 0 && amountForFreeShipping > 0 ? (
        <p className="rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 px-3 py-2 text-xs text-ink-700">
          Add{" "}
          <strong className="font-semibold text-ink-900">
            {formatINR(amountForFreeShipping)}
          </strong>{" "}
          more for free shipping (orders above{" "}
          {formatINR(quote.freeShippingThresholdPaise)}).
        </p>
      ) : null}
    </div>
  );
}
