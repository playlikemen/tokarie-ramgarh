import { cookies } from "next/headers";
import { Suspense } from "react";
import { AnnouncementBar } from "@/components/store/announcement-bar";
import { CartHydrator } from "@/components/store/cart-hydrator";
import { Footer } from "@/components/store/footer";
import { LocaleProvider } from "@/components/store/locale-provider";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";
import { SiteHeader } from "@/components/store/site-header";
import { WishlistHydrator } from "@/components/store/wishlist-hydrator";
import { getCategoriesWithCounts } from "@/server/services/catalog";
import { listLocalitiesWithProducts } from "@/server/services/sellers";
import {
  getAnnouncementSettings,
  getSocialSettings,
  getStoreSettings,
} from "@/server/services/settings";

async function AnnouncementSlot() {
  const [settings, cookieStore] = await Promise.all([
    getAnnouncementSettings(),
    cookies(),
  ]);
  const dismissed = cookieStore.get("tr_ann_dismissed")?.value === "1";
  return <AnnouncementBar settings={settings} initiallyDismissed={dismissed} />;
}

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [store, social, categories, localities] = await Promise.all([
    getStoreSettings(),
    getSocialSettings(),
    getCategoriesWithCounts(),
    listLocalitiesWithProducts(),
  ]);

  return (
    <LocaleProvider>
      <div className="flex min-h-screen flex-col">
        <Suspense fallback={null}>
          <WishlistHydrator />
        </Suspense>

        <Suspense fallback={null}>
          <CartHydrator />
        </Suspense>

        <Suspense fallback={null}>
          <AnnouncementSlot />
        </Suspense>

        <SiteHeader categories={categories} store={store} />

        <main id="main-content" className="flex-1 pb-24 lg:pb-0">
          {children}
        </main>

        <Footer
          store={store}
          social={social}
          categories={categories}
          localities={localities}
        />

        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </div>
    </LocaleProvider>
  );
}
