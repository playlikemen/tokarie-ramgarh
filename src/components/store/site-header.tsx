import { Suspense } from "react";
import { getSession } from "@/server/auth/guards";
import {
  type CategorySummary,
  getCategoriesWithCounts,
} from "@/server/services/catalog";
import { getUnreadNotificationCount } from "@/server/services/notifications";
import type { StoreSettingsValue } from "@/server/validators/settings";
import { SiteHeaderClient } from "./site-header-client";

interface StoreBrandProps {
  name?: string;
  tagline?: string;
  logoUrl?: string | null;
}

async function HeaderWithSession({
  categories,
  store,
}: {
  categories: CategorySummary[];
  store?: StoreBrandProps;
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
      store={store}
    />
  );
}

export async function SiteHeader({
  categories,
  store,
}: {
  categories?: CategorySummary[];
  store?: StoreSettingsValue;
} = {}) {
  const resolvedCategories = categories ?? (await getCategoriesWithCounts());
  const brandProps: StoreBrandProps | undefined = store
    ? {
        name: store.name,
        tagline: store.tagline,
        logoUrl: store.logoUrl,
      }
    : undefined;

  return (
    <Suspense
      fallback={
        <SiteHeaderClient
          categories={resolvedCategories}
          userName={null}
          unreadNotifications={0}
          store={brandProps}
        />
      }
    >
      <HeaderWithSession categories={resolvedCategories} store={brandProps} />
    </Suspense>
  );
}
