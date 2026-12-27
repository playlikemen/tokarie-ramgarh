import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckoutSuccessClient } from "@/components/store/checkout-success-client";
import { requireUserPage } from "@/server/auth/guards";
import { getCheckoutSuccessOrder } from "@/server/services/checkout";

export const metadata: Metadata = {
  title: "Order Status",
  description: "Confirmation status for your Ramgarh की Tokrie order.",
};

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const [{ order: orderNumber }, user] = await Promise.all([
    searchParams,
    requireUserPage("/checkout"),
  ]);

  if (!orderNumber) {
    notFound();
  }

  const order = await getCheckoutSuccessOrder(user.id, orderNumber);
  if (!order) {
    notFound();
  }

  return <CheckoutSuccessClient order={order} />;
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Suspense
        fallback={
          <div className="mx-auto h-72 max-w-2xl animate-pulse rounded-[var(--radius-lg)] bg-beige-200" />
        }
      >
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
