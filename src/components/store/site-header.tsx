import { Suspense } from "react";
import { getSession } from "@/server/auth/guards";
import {
  type CategorySummary,
  getCategoriesWithCounts,
} from "@/server/services/catalog";
import { getUnreadNotificationCount } from "@/server/services/notifications";
import { SiteHeaderClient } from "./site-header-client";

async function HeaderWithSession({
  categories,
}: {
  categories: CategorySummary[];
}) {
  const session = await getSession();

  const unreadNotifications = session
    ? await getUnreadNotificationCount(session.user.id).catch(() => 0)
    : 0;

  return (
    <SiteHeaderClient
      categories={categories}
      userName={session?.user.name ?? null}
      unreadNotifications={unreadNotifications}
    />
  );
}

export async function SiteHeader({
  categories,
}: {
  categories?: CategorySummary[];
} = {}) {
  const resolvedCategories = categories ?? (await getCategoriesWithCounts());
  return (
    <Suspense
      fallback={
        <SiteHeaderClient
          categories={resolvedCategories}
          userName={null}
          unreadNotifications={0}
        />
      }
    >
      <HeaderWithSession categories={resolvedCategories} />
    </Suspense>
  );
}
