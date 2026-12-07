import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { productVariants, products } from "@/server/db/schema/catalog";
import { inventory } from "@/server/db/schema/inventory";

async function AdminGuarded({ children }: { children: React.ReactNode }) {
  const ctx = await requireStaffPage();

  let lowStockBadgeCount = 0;
  if (ctx.permissions.has("inventory.read")) {
    const [row] = await db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          ne(products.status, "archived"),
          isNull(products.archivedAt),
          sql`(${inventory.onHand} - ${inventory.reserved}) <= ${inventory.lowStockThreshold}`,
        ),
      );
    lowStockBadgeCount = row?.count ?? 0;
  }

  return (
    <AdminShell
      lowStockBadgeCount={lowStockBadgeCount}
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
