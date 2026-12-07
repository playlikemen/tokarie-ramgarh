import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  CouponsManager,
  type SerializedAdminCoupon,
} from "@/components/admin/coupons/coupons-manager";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminCoupons } from "@/server/services/admin-coupons";

export const metadata: Metadata = {
  title: "Admin Coupons",
};

async function AdminCouponsContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "coupons.write")) {
    notFound();
  }

  const data = await listAdminCoupons(ctx);

  const serializedCoupons: SerializedAdminCoupon[] = data.coupons.map((c) => ({
    ...c,
    startsAt: c.startsAt ? c.startsAt.toISOString() : null,
    endsAt: c.endsAt ? c.endsAt.toISOString() : null,
    lastRedeemedAt: c.lastRedeemedAt ? c.lastRedeemedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <CouponsManager
      coupons={serializedCoupons}
      productOptions={data.productOptions.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
      }))}
      categoryOptions={data.categoryOptions.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      }))}
    />
  );
}

export default function AdminCouponsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={6} />}>
      <AdminCouponsContent />
    </Suspense>
  );
}
