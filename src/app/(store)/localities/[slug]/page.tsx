import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { MapPin, Package } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductCard } from "@/components/store/product-card";
import { SellerCard } from "@/components/store/seller-card";
import { Badge } from "@/components/ui/badge";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import {
  getLocalityDetailBySlug,
  listAllActiveLocalities,
  LOCALITY_DETAIL_PRODUCT_LIMIT,
} from "@/server/services/localities";

// Blocks on the slug lookup so unknown slugs get a real 404 status, not a streamed soft 404.
export const instant = false;

export async function generateStaticParams() {
  try {
    const rows = await listAllActiveLocalities();
    return rows.map((loc) => ({ slug: loc.slug }));
  } catch {
    return [];
  }
}

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lookup = await getLocalityDetailBySlug(slug);
  if (lookup.status !== "found") {
    return { title: "Locality Not Found" };
  }

  const { locality } = lookup;
  const title = `${locality.name} — Local Products`;
  const description =
    locality.description ||
    `Explore products and local sellers from ${locality.name}, ${locality.district} on Ramgarh की Tokrie.`;
  const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/localities/${locality.slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...buildSocialMetadata({ title, description, url: canonicalUrl }),
  };
}

export default async function LocalityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // Resolve before any Suspense boundary so missing slugs return a real 404.
  const { slug } = await params;
  const lookup = await getLocalityDetailBySlug(slug);

  if (lookup.status === "redirect") {
    permanentRedirect(`/localities/${lookup.slug}`);
  }
  if (lookup.status === "not_found") {
    notFound();
  }

  const { locality } = lookup;

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: locality.name },
        ]}
      />

      <header className="space-y-3 rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200/50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">
            <MapPin className="size-3" aria-hidden="true" />
            {locality.district} District · {locality.type}
          </Badge>
          {locality.isDemo && showDemoBadges ? (
            <Badge variant="demo">Demo Locality</Badge>
          ) : null}
        </div>
        <h1 className="text-h1 text-ink-900">{locality.name}</h1>
        {locality.description ? (
          <p className="max-w-2xl text-base text-ink-700">
            {locality.description}
          </p>
        ) : null}
        {locality.pincodes.length > 0 ? (
          <p className="text-xs text-ink-600 tabular-nums">
            Configured PIN codes: {locality.pincodes.join(", ")}
          </p>
        ) : null}
      </header>

      {locality.sellers.length > 0 ? (
        <section className="space-y-5">
          <h2 className="text-h2 text-ink-900">
            Sellers in {locality.name}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locality.sellers.map((seller) => (
              <SellerCard key={seller.id} seller={seller} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-h2 text-ink-900">
            Products from {locality.name}
          </h2>
          {locality.products.length >= LOCALITY_DETAIL_PRODUCT_LIMIT ? (
            <Link
              href={`/shop?locality=${encodeURIComponent(locality.slug)}`}
              className="text-sm font-semibold text-forest-700 hover:underline underline-offset-4"
            >
              View all products →
            </Link>
          ) : null}
        </div>
        {locality.products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No active products listed for this locality yet"
            description="Browse all Ramgarh district listings or discover sellers across the marketplace."
            actionLabel="Browse all products"
            actionHref="/shop"
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {locality.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
