import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { CheckoutClient } from "@/components/store/checkout-client";
import { requireUserPage } from "@/server/auth/guards";
import { features } from "@/server/config";
import { log } from "@/server/log";
import { listUserAddresses } from "@/server/services/addresses";
import {
  getCartView,
  mergeGuestCartToUser,
  readGuestCartToken,
} from "@/server/services/cart";
import { quote } from "@/server/services/pricing";
import { getDeliverySettings } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Ramgarh की Tokrie order.",
};

function parseBuyNowParam(
  raw?: string,
): { variantId: string; quantity: number } | null {
  if (!raw) return null;
  const parts = raw.split(":");
  if (parts.length !== 2) return null;
  const variantId = parts[0]!;
  const qty = Number(parts[1]);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      variantId,
    )
  ) {
    return null;
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) return null;
  return { variantId, quantity: qty };
}

async function CheckoutContent({
  searchParams,
}: {
  searchParams: Promise<{ buyNow?: string }>;
}) {
  const [{ buyNow: buyNowRaw }, user] = await Promise.all([
    searchParams,
    requireUserPage("/checkout"),
  ]);

  const guestToken = await readGuestCartToken();
  if (guestToken) {
    try {
      await mergeGuestCartToUser(user.id, guestToken);
    } catch (error) {
      log.warn("checkout.page_guest_merge_failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const buyNow = parseBuyNowParam(buyNowRaw);
  const [addresses, deliverySettings] = await Promise.all([
    listUserAddresses(user.id),
    getDeliverySettings(),
  ]);

  const defaultPin =
    addresses.find((a) => a.isDefault)?.pincode ??
    addresses[0]?.pincode ??
    null;

  const initialQuote = buyNow
    ? await quote({
        lines: [{ variantId: buyNow.variantId, quantity: buyNow.quantity }],
        pincode: defaultPin,
        userId: user.id,
      })
    : (
        await getCartView({
          userId: user.id,
          pincode: defaultPin,
        })
      ).quote;

  return (
    <CheckoutClient
      initialAddresses={addresses}
      initialQuote={initialQuote}
      buyNow={buyNow}
      onlinePaymentsEnabled={features.onlinePayments}
      codEnabled={deliverySettings.codEnabled}
    />
  );
}

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ buyNow?: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Secure Order</p>
        <h1 className="text-h1 text-ink-900">Checkout</h1>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-[var(--radius-lg)] bg-beige-200 lg:col-span-8" />
            <div className="h-72 animate-pulse rounded-[var(--radius-lg)] bg-beige-200 lg:col-span-4" />
          </div>
        }
      >
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
