import { Suspense } from "react";
import { getSession } from "@/server/auth/guards";
import { getCategoriesWithCounts } from "@/server/services/catalog";
import { SiteHeaderClient } from "./site-header-client";

async function HeaderWithSession() {
  const [categories, session] = await Promise.all([
    getCategoriesWithCounts(),
    getSession(),
  ]);

  return (
    <SiteHeaderClient
      categories={categories}
      userName={session?.user.name ?? null}
    />
  );
}

export async function SiteHeader() {
  const categories = await getCategoriesWithCounts();
  return (
    <Suspense
      fallback={<SiteHeaderClient categories={categories} userName={null} />}
    >
      <HeaderWithSession />
    </Suspense>
  );
}
