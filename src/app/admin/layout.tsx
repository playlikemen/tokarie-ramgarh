import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { Suspense } from "react";
import { AdminShell, type AdminNavBadges } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import {
  productVariants,
  products,
  sellerSubmissions,
} from "@/server/db/schema/catalog";
import { reviews } from "@/server/db/schema/engagement";
import { inventory } from "@/server/db/schema/inventory";
import { notifications } from "@/server/db/schema/notifications";
import { orders } from "@/server/db/schema/orders";

async function AdminGuarded({ children }: { children: React.ReactNode }) {
  const ctx = await requireStaffPage();

  const [
    lowStockCount,
    pendingOrdersCount,
    pendingSubmissionsCount,
    pendingReviewsCount,
    unreadInboxCount,
  ] = await Promise.all([
    ctx.permissions.has("inventory.read")
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(inventory)
          .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(
            and(
              ne(products.status, "archived"),
              isNull(products.archivedAt),
              sql`(${inventory.onHand} - ${inventory.reserved}) <= ${inventory.lowStockThreshold}`,
            ),
          )
          .then((r) => r[0]?.count ?? 0)
      : Promise.resolve(0),

    ctx.permissions.has("orders.read")
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(orders)
          .where(
            inArray(orders.status, [
              "placed",
              "confirmed",
              "processing",
              "packed",
            ]),
          )
          .then((r) => r[0]?.count ?? 0)
      : Promise.resolve(0),

    ctx.permissions.has("sellers.write")
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(sellerSubmissions)
          .where(eq(sellerSubmissions.status, "pending"))
          .then((r) => r[0]?.count ?? 0)
      : Promise.resolve(0),

    ctx.permissions.has("reviews.moderate")
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(eq(reviews.status, "pending"))
          .then((r) => r[0]?.count ?? 0)
      : Promise.resolve(0),

    ctx.permissions.has("content.write")
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(notifications)
          .where(
            and(
              eq(notifications.userId, ctx.user.id),
              isNull(notifications.readAt),
            ),
          )
          .then((r) => r[0]?.count ?? 0)
      : Promise.resolve(0),
  ]);

  const badges: AdminNavBadges = {
    lowStock: lowStockCount,
    pendingOrders: pendingOrdersCount,
    pendingSubmissions: pendingSubmissionsCount,
    pendingReviews: pendingReviewsCount,
    unreadInbox: unreadInboxCount,
  };

  return (
    <AdminShell
      badges={badges}
      staff={{
        userName: ctx.user.name,
        userEmail: ctx.user.email,
        roleName: ctx.role.name,
        permissions: Array.from(ctx.permissions),
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream-100 p-8">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="mt-6 h-96 w-full" />
        </div>
      }
    >
      <AdminGuarded>{children}</AdminGuarded>
    </Suspense>
  );
}
