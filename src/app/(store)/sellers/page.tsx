import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { SellerCard } from "@/components/store/seller-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import { listAllActiveLocalities } from "@/server/services/localities";
import { listActiveSellers } from "@/server/services/sellers";

const pageTitle = "Local Sellers";
const pageDescription =
  "Discover verified local businesses, artisans, farmers, and self-help groups selling on Ramgarh की Tokrie.";
const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/sellers`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: canonicalUrl,
  },
  ...buildSocialMetadata({
    title: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
  }),
};

async function SellersDirectoryContent({
  searchParams,
}: {
  searchParams: Promise<{ locality?: string }>;
}) {
  const { locality } = await searchParams;
  const localitySlug = locality?.trim() || undefined;

  const [sellers, localities] = await Promise.all([
    listActiveSellers({ localitySlug }),
    listAllActiveLocalities(),
  ]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Local Sellers" },
        ]}
      />

      <div className="flex flex-col justify-between gap-4 border-b border-beige-300 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-eyebrow text-terracotta-600">Community Directory</p>
          <h1 className="text-h1 text-ink-900">Local Sellers & Artisans</h1>
          <p className="max-w-2xl text-base text-ink-600">
            Browse verified businesses and local producers across Ramgarh district.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/sell-with-us">Sell on Ramgarh की Tokrie</Link>
        </Button>
      </div>

      {localities.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/sellers"
            className={cn(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-medium transition-colors",
              !localitySlug
                ? "border-forest-700 bg-forest-700 text-cream-50"
                : "border-beige-300 bg-cream-50 text-ink-800 hover:bg-beige-200",
            )}
          >
            All localities
          </Link>
          {localities.map((loc) => (
            <Link
              key={loc.id}
              href={`/sellers?locality=${encodeURIComponent(loc.slug)}`}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-medium transition-colors",
                localitySlug === loc.slug
                  ? "border-forest-700 bg-forest-700 text-cream-50"
                  : "border-beige-300 bg-cream-50 text-ink-800 hover:bg-beige-200",
              )}
            >
              {loc.name}
            </Link>
          ))}
        </div>
      ) : null}

      {sellers.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No active sellers for this filter"
          description="Try clearing the locality filter or explore the full seller directory."
          actionLabel="View all sellers"
          actionHref="/sellers"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sellers.map((seller) => (
            <SellerCard key={seller.id} seller={seller} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SellersPage({
  searchParams,
}: {
  searchParams: Promise<{ locality?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-10 w-64 animate-pulse rounded bg-beige-200" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-[var(--radius-md)] bg-beige-200"
              />
            ))}
          </div>
        </div>
      }
    >
      <SellersDirectoryContent searchParams={searchParams} />
    </Suspense>
  );
}
