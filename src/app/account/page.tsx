import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bell, Heart, MapPin, Package } from "lucide-react";
import { AccountSignOutButton } from "@/components/account/profile-forms";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUserPage } from "@/server/auth/guards";
import { getCustomerOverview } from "@/server/services/account-orders";

export const metadata: Metadata = {
  title: "My Account",
  description: "Overview of your Ramgarh की Tokrie orders, addresses, and notifications.",
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

async function AccountOverviewContent() {
  const user = await requireUserPage("/account");
  const overview = await getCustomerOverview(user.id);

  const stats = [
    {
      label: "Orders",
      value: overview.totalOrderCount,
      href: "/account/orders",
      icon: Package,
      note: "View & track orders",
    },
    {
      label: "Saved Addresses",
      value: overview.addressCount,
      href: "/account/addresses",
      icon: MapPin,
      note: "Manage delivery locations",
    },
    {
      label: "Unread Alerts",
      value: overview.unreadNotificationCount,
      href: "/account/notifications",
      icon: Bell,
      note: "Order & account updates",
    },
    {
      label: "Wishlist",
      value: overview.wishlistCount,
      href: "/wishlist",
      icon: Heart,
      note: "Saved local products",
    },
  ] as const;

  return (
    <div className="space-y-8">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "My Account" }]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige-300 pb-6">
        <div className="space-y-1">
          <p className="text-eyebrow text-terracotta-600">Customer Account</p>
          <h1 className="text-h1 text-ink-900">Namaste, {user.name}</h1>
          <p className="text-sm text-ink-600">
            {user.email}
            {user.phone ? ` · ${user.phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/account/profile">Edit Profile</Link>
          </Button>
          <AccountSignOutButton />
        </div>
      </div>

      <section
        aria-label="Account summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.href}
              href={stat.href}
              className="group flex flex-col justify-between rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink-600">
                  {stat.label}
                </span>
                <span className="flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-beige-200 text-forest-700">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl text-ink-900 tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-forest-700 group-hover:underline underline-offset-4">
                <span>{stat.note}</span>
                <ArrowRight className="size-3" aria-hidden="true" />
              </p>
            </Link>
          );
        })}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h3 text-ink-900">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="text-sm font-semibold text-forest-700 hover:underline underline-offset-4"
          >
            View all orders
          </Link>
        </div>

        {overview.recentOrders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place an order from Ramgarh sellers, you can track delivery updates and download invoices here."
            actionLabel="Start Shopping"
            actionHref="/shop"
          />
        ) : (
          <div className="space-y-3">
            {overview.recentOrders.map((order) => (
              <article
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="font-semibold text-ink-900 hover:text-forest-700 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <StatusBadge status={order.status} />
                    <Badge variant="outline">
                      {order.paymentMethod === "cod" ? "COD" : "Razorpay"} ·{" "}
                      {order.paymentStatus}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-600">
                    Placed {formatDate(order.placedAt)} · {order.itemCount}{" "}
                    {order.itemCount === 1 ? "item" : "items"}
                    {order.items[0]
                      ? ` · ${order.items[0].productName}${
                          order.items.length > 1
                            ? ` + ${order.items.length - 1} more`
                            : ""
                        }`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <Price pricePaise={order.totalPaise} size="md" />
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/account/orders/${order.id}`}>
                      Track Order
                    </Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-16 w-2/3" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
          <Skeleton className="h-56 w-full" />
        </div>
      }
    >
      <AccountOverviewContent />
    </Suspense>
  );
}
