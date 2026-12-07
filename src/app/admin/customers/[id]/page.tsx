import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  CustomerDetailClient,
  type SerializedCustomerDetail,
} from "@/components/admin/customers/customer-detail-client";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { can } from "@/server/rbac/can";
import { getAdminCustomerDetail } from "@/server/services/admin-customers";

export const metadata: Metadata = {
  title: "Customer Profile · Admin",
};

async function AdminCustomerDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "customers.read")) {
    notFound();
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let detail: Awaited<ReturnType<typeof getAdminCustomerDetail>>;
  try {
    detail = await getAdminCustomerDetail(ctx, id);
  } catch (err) {
    if (
      err instanceof AppError &&
      (err.code === "NOT_FOUND" || err.code === "FORBIDDEN")
    ) {
      notFound();
    }
    throw err;
  }

  const serialized: SerializedCustomerDetail = {
    customer: {
      ...detail.customer,
      createdAt: detail.customer.createdAt.toISOString(),
    },
    stats: {
      ...detail.stats,
      lastOrderAt: detail.stats.lastOrderAt
        ? detail.stats.lastOrderAt.toISOString()
        : null,
    },
    addresses: detail.addresses,
    orders: detail.orders.map((o) => ({
      ...o,
      placedAt: o.placedAt.toISOString(),
    })),
    permissions: detail.permissions,
  };

  return <CustomerDetailClient detail={serialized} />;
}

export default function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} cols={4} />}>
      <AdminCustomerDetailContent params={params} />
    </Suspense>
  );
}
