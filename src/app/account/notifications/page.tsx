import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsList } from "@/components/account/notifications-list";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUserPage } from "@/server/auth/guards";
import { listUserNotifications } from "@/server/services/notifications";

export const metadata: Metadata = {
  title: "Notifications",
  description: "View your Ramgarh की Tokrie order and account notifications.",
};

async function NotificationsContent() {
  const user = await requireUserPage("/account/notifications");
  const items = await listUserNotifications(user.id);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Notifications" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Activity Center</p>
        <h1 className="text-h1 text-ink-900">Notifications</h1>
      </div>

      <NotificationsList initialNotifications={items} />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-14 w-1/2" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      }
    >
      <NotificationsContent />
    </Suspense>
  );
}
