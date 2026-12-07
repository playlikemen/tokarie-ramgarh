"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Bell, Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/server/actions/account";
import type { UserNotificationItem } from "@/server/services/notifications";

const TYPE_BADGE: Record<
  UserNotificationItem["type"],
  { label: string; variant: "default" | "secondary" | "accent" | "success" | "warning" | "danger" | "info" }
> = {
  account_created: { label: "Welcome", variant: "success" },
  order_placed: { label: "Order Placed", variant: "info" },
  payment_success: { label: "Payment Confirmed", variant: "success" },
  payment_failed: { label: "Payment Failed", variant: "danger" },
  order_confirmed: { label: "Order Confirmed", variant: "info" },
  order_packed: { label: "Order Packed", variant: "secondary" },
  order_shipped: { label: "Shipped", variant: "accent" },
  order_out_for_delivery: { label: "Out for Delivery", variant: "accent" },
  order_delivered: { label: "Delivered", variant: "success" },
  order_cancelled: { label: "Cancelled", variant: "danger" },
  refund_initiated: { label: "Refund Initiated", variant: "warning" },
  refund_completed: { label: "Refund Completed", variant: "success" },
  return_update: { label: "Return Update", variant: "warning" },
  system: { label: "Update", variant: "secondary" },
};

function formatNotificationTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

interface NotificationsListProps {
  initialNotifications: UserNotificationItem[];
}

export function NotificationsList({
  initialNotifications,
}: NotificationsListProps) {
  const router = useRouter();
  const [items, setItems] =
    useState<UserNotificationItem[]>(initialNotifications);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = items.filter((item) => !item.readAt).length;

  async function handleMarkRead(notificationId: string) {
    setBusyId(notificationId);
    const res = await markNotificationReadAction({ notificationId });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    const now = new Date();
    setItems((prev) =>
      prev.map((item) =>
        item.id === notificationId ? { ...item, readAt: now } : item,
      ),
    );
    router.refresh();
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    const res = await markAllNotificationsReadAction({});
    setMarkingAll(false);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    const now = new Date();
    setItems((prev) =>
      prev.map((item) => (item.readAt ? item : { ...item, readAt: now })),
    );
    toast.success("All notifications marked as read.");
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        description="Updates about your orders, payments, and account activity will appear here."
        actionLabel="Browse Shop"
        actionHref="/shop"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600">
          {unreadCount > 0
            ? `${unreadCount} unread ${unreadCount === 1 ? "notification" : "notifications"}`
            : "All caught up"}
        </p>

        {unreadCount > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={markingAll}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            <span>Mark all as read</span>
          </Button>
        ) : null}
      </div>

      <ul className="space-y-3">
        {items.map((item) => {
          const isUnread = !item.readAt;
          const badgeMeta = TYPE_BADGE[item.type] ?? TYPE_BADGE.system;
          const safeHref =
            item.href && /^\/(?!\/)/.test(item.href) ? item.href : null;

          return (
            <li
              key={item.id}
              className={cn(
                "rounded-[var(--radius-md)] border p-4 transition-colors sm:p-5",
                isUnread
                  ? "border-forest-700/40 bg-forest-100/35"
                  : "border-beige-300 bg-cream-50",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnread ? (
                      <span
                        className="inline-block size-2 rounded-full bg-terracotta-500"
                        aria-label="Unread"
                      />
                    ) : null}
                    <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
                    <time
                      dateTime={new Date(item.createdAt).toISOString()}
                      className="text-xs text-ink-600 tabular-nums"
                    >
                      {formatNotificationTime(item.createdAt)}
                    </time>
                  </div>

                  <h2 className="font-semibold text-ink-900">{item.title}</h2>
                  <p className="text-sm text-ink-700">{item.body}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {safeHref ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={safeHref}>
                        <span>View</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                  {isUnread ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      loading={busyId === item.id}
                      onClick={() => handleMarkRead(item.id)}
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Mark read</span>
                    </Button>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
