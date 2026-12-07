import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SellerDetailClient } from "@/components/admin/modules/seller-detail-client";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { getAdminSellerById } from "@/server/services/admin-sellers";

export const metadata: Metadata = {
  title: "Admin — Seller Detail",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function SellerDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "sellers.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "sellers.write" permission.`}
      />
    );
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const detail = await getAdminSellerById(id);
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Sellers", href: "/admin/sellers" },
          { label: detail.seller.businessName },
        ]}
      />
      <SellerDetailClient
        seller={detail.seller}
        products={detail.products}
        localities={detail.localities}
      />
    </div>
  );
}

export default function AdminSellerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <SellerDetailContent params={params} />
    </Suspense>
  );
}
