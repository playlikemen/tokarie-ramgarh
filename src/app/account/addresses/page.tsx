import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressManager } from "@/components/account/address-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUserPage } from "@/server/auth/guards";
import { listUserAddresses } from "@/server/services/addresses";

export const metadata: Metadata = {
  title: "Saved Addresses",
  description: "Manage your delivery addresses for Ramgarh की Tokrie.",
};

async function AddressesContent() {
  const user = await requireUserPage("/account/addresses");
  const addresses = await listUserAddresses(user.id);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Saved Addresses" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Delivery Book</p>
        <h1 className="text-h1 text-ink-900">Saved Addresses</h1>
      </div>

      <AddressManager initialAddresses={addresses} />
    </div>
  );
}

export default function AddressesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-1/2" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        </div>
      }
    >
      <AddressesContent />
    </Suspense>
  );
}
