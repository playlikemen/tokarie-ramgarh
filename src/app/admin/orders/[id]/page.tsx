import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  OrderDetailClient,
  type SerializedOrderDetail,
} from "@/components/admin/orders/order-detail-client";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { can } from "@/server/rbac/can";
import { getAdminOrderDetail } from "@/server/services/admin-orders";

export const metadata: Metadata = {
  title: "Order Details · Admin",
};

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "orders.read")) {
    notFound();
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let detail: Awaited<ReturnType<typeof getAdminOrderDetail>>;
  try {
    detail = await getAdminOrderDetail(ctx, id);
  } catch (err) {
    if (
      err instanceof AppError &&
      (err.code === "NOT_FOUND" || err.code === "FORBIDDEN")
    ) {
      notFound();
    }
    throw err;
  }

  const serialized: SerializedOrderDetail = {
    ...detail,
    order: {
      ...detail.order,
      placedAt: detail.order.placedAt.toISOString(),
      deliveredAt: detail.order.deliveredAt
        ? detail.order.deliveredAt.toISOString()
        : null,
      cancelledAt: detail.order.cancelledAt
        ? detail.order.cancelledAt.toISOString()
        : null,
    },
    payments: detail.payments.map((p) => ({
      ...p,
      capturedAt: p.capturedAt ? p.capturedAt.toISOString() : null,
      settledAt: p.settledAt ? p.settledAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    })),
    refunds: detail.refunds.map((r) => ({
      ...r,
      processedAt: r.processedAt ? r.processedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    })),
    history: detail.history.map((h) => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
    })),
  };

  return <OrderDetailClient detail={serialized} />;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} cols={4} />}>
      <AdminOrderDetailContent params={params} />
    </Suspense>
  );
}
