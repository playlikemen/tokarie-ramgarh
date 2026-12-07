import { Suspense } from "react";
import { getSession } from "@/server/auth/guards";
import { getCategoriesWithCounts } from "@/server/services/catalog";
import { getUnreadNotificationCount } from "@/server/services/notifications";
import { SiteHeaderClient } from "./site-header-client";

async function HeaderWithSession() {
  const [categories, session] = await Promise.all([
    getCategoriesWithCounts(),
    getSession(),
  ]);

  const unreadNotifications = session
    ? await getUnreadNotificationCount(session.user.id)
    : 0;

  return (
    <SiteHeaderClient
      categories={categories}
      userName={session?.user.name ?? null}
      unreadNotifications={unreadNotifications}
    />
  );
}

export async function SiteHeader() {
  const categories = await getCategoriesWithCounts();
  return (
    <Suspense
      fallback={
        <SiteHeaderClient
          categories={categories}
          userName={null}
          unreadNotifications={0}
        />
      }
    >
      <HeaderWithSession />
    </Suspense>
  );
}
