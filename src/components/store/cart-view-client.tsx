"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  applyCouponAction,
  removeCartItemAction,
  removeCouponAction,
  updateCartItemAction,
} from "@/server/actions/cart";
import type { CartView } from "@/server/services/cart";
import { setCartCount } from "./cart-store";
import { OrderSummary } from "./order-summary";

interface CartViewClientProps {
  initialView: CartView;
}

export function CartViewClient({ initialView }: CartViewClientProps) {
  const [view, setView] = useState<CartView>(initialView);
  const [busyVariant, setBusyVariant] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);

  const { quote } = view;

  async function handleQuantityChange(variantId: string, nextQty: number) {
    setBusyVariant(variantId);
    try {
      const res = await updateCartItemAction({ variantId, quantity: nextQty });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setView(res.data);
      setCartCount(res.data.itemCount);
    } catch {
      toast.error("Unable to update quantity right now. Please try again.");
    } finally {
      setBusyVariant(null);
    }
  }

  async function handleRemove(variantId: string) {
    setBusyVariant(variantId);
    try {
      const res = await removeCartItemAction({ variantId });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setView(res.data);
      setCartCount(res.data.itemCount);
      toast.success("Item removed from cart");
    } catch {
      toast.error("Unable to remove item right now. Please try again.");
    } finally {
      setBusyVariant(null);
    }
  }

  async function handleApplyCoupon(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!couponInput.trim() || couponBusy) return;
    setCouponBusy(true);
    try {
      const res = await applyCouponAction({ code: couponInput.trim() });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setView(res.data);
      setCouponInput("");
      toast.success(`Coupon ${res.data.quote.coupon?.code ?? ""} applied`);
    } catch {
      toast.error("Unable to apply coupon right now. Please try again.");
    } finally {
      setCouponBusy(false);
    }
  }

  async function handleRemoveCoupon() {
    setCouponBusy(true);
    try {
      const res = await removeCouponAction({});
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setView(res.data);
      toast.success("Coupon removed");
    } catch {
      toast.error("Unable to remove coupon right now. Please try again.");
    } finally {
      setCouponBusy(false);
    }
  }

  if (quote.lines.length === 0 && quote.issues.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your shopping cart is empty"
        description="Browse locally crafted staples, foods, handlooms, and forest honey from Ramgarh."
        actionLabel="Continue shopping"
        actionHref="/shop"
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="space-y-4 lg:col-span-8">
        {quote.issues.length > 0 ? (
          <div
            role="alert"
            className="space-y-2 rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 p-4 text-sm text-ink-900"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
              <span>Please review updates to your cart</span>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-xs text-ink-700">
              {quote.issues.map((issue, idx) => (
                <li key={`${issue.code}-${idx}`}>{issue.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {quote.lines.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No active items left in your cart"
            description="Previously added items went out of stock or became unavailable."
            actionLabel="Browse products"
            actionHref="/shop"
          />
        ) : (
          <div className="divide-y divide-beige-300 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)]">
            {quote.lines.map((line) => (
              <div
                key={line.variantId}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-4">
                  <Link
                    href={`/products/${line.productSlug}`}
                    className="relative size-20 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200"
                  >
                    <Image
                      src={
                        line.imageUrl ?? "/images/placeholders/basket-weave.svg"
                      }
                      alt={line.productName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="space-y-1">
                    <p className="text-xs text-ink-600">{line.sellerName}</p>
                    <Link
                      href={`/products/${line.productSlug}`}
                      className="font-sans text-sm font-semibold text-ink-900 hover:text-forest-700 hover:underline sm:text-base"
                    >
                      {line.productName}
                    </Link>
                    <p className="text-xs text-ink-600">
                      Option: {line.variantName} · SKU {line.sku}
                    </p>
                    <Price
                      pricePaise={line.unitPricePaise}
                      mrpPaise={line.unitMrpPaise}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <QuantityStepper
                    value={line.quantity}
                    min={1}
                    max={Math.min(20, line.availableStock)}
                    disabled={busyVariant === line.variantId}
                    onChange={(nextQty) =>
                      handleQuantityChange(line.variantId, nextQty)
                    }
                    label={`Quantity for ${line.productName}`}
                  />

                  <div className="min-w-20 text-right">
                    <Price pricePaise={line.lineSubtotalPaise} size="sm" />
                  </div>

                  <button
                    type="button"
                    disabled={busyVariant === line.variantId}
                    onClick={() => handleRemove(line.variantId)}
                    aria-label={`Remove ${line.productName}`}
                    className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] text-ink-500 transition-colors hover:bg-beige-200 hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2">
          <Link
            href="/shop"
            className="text-sm font-semibold text-forest-700 hover:underline underline-offset-4"
          >
            ← Continue shopping
          </Link>
        </div>
      </div>

      <aside className="space-y-5 lg:col-span-4">
        {quote.lines.length > 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink-900">
              <Tag className="size-4 text-terracotta-600" aria-hidden="true" />
              <span>Apply Coupon</span>
            </h2>

            {quote.coupon ? (
              <div className="mt-3 flex items-center justify-between rounded-[var(--radius-sm)] border border-forest-600/30 bg-forest-100/50 px-3 py-2 text-xs">
                <div>
                  <p className="font-bold text-forest-800">
                    {quote.coupon.code}
                  </p>
                  {quote.coupon.description ? (
                    <p className="text-ink-700">{quote.coupon.description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={couponBusy}
                  onClick={handleRemoveCoupon}
                  aria-label="Remove coupon"
                  className="inline-flex size-8 items-center justify-center rounded hover:bg-beige-200"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="mt-3 flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g., WELCOME10)"
                  aria-label="Coupon code"
                />
                <Button type="submit" variant="outline" loading={couponBusy}>
                  Apply
                </Button>
              </form>
            )}
          </div>
        ) : null}

        <OrderSummary quote={quote} />

        {quote.lines.length > 0 ? (
          <Button asChild variant="primary" size="lg" className="w-full">
            <Link href="/checkout">Proceed to Checkout</Link>
          </Button>
        ) : null}
      </aside>
    </div>
  );
}
