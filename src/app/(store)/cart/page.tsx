import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { CartViewClient } from "@/components/store/cart-view-client";
import { getSession } from "@/server/auth/guards";
import { log } from "@/server/log";
import {
  getCartView,
  mergeGuestCartToUser,
  readGuestCartToken,
} from "@/server/services/cart";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description: "Review your selected Ramgarh products and proceed to checkout.",
};

async function CartPageContent() {
  const [session, guestToken] = await Promise.all([
    getSession(),
    readGuestCartToken(),
  ]);

  if (session && guestToken) {
    try {
      await mergeGuestCartToUser(session.user.id, guestToken);
    } catch (error) {
      log.warn("cart.page_guest_merge_failed", {
        userId: session.user.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const initialView = await getCartView({
    userId: session?.user.id,
    guestToken: session ? null : guestToken,
  });

  return <CartViewClient initialView={initialView} />;
}

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cart" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Your Basket</p>
        <h1 className="text-h1 text-ink-900">Shopping Cart</h1>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-[var(--radius-lg)] bg-beige-200 lg:col-span-8" />
            <div className="h-64 animate-pulse rounded-[var(--radius-lg)] bg-beige-200 lg:col-span-4" />
          </div>
        }
      >
        <CartPageContent />
      </Suspense>
    </div>
  );
}
