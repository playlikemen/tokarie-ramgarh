import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BadgeCheck, MapPin, Package } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductCard } from "@/components/store/product-card";
import { Badge } from "@/components/ui/badge";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import {
  getSellerDetailBySlug,
  listActiveSellers,
} from "@/server/services/sellers";

// Blocks on the slug lookup so unknown slugs get a real 404 status, not a streamed soft 404.
export const instant = false;

export async function generateStaticParams() {
  try {
    const rows = await listActiveSellers();
    return rows.map((seller) => ({ slug: seller.slug }));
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
  const lookup = await getSellerDetailBySlug(slug);
  if (lookup.status !== "found") {
    return { title: "Seller Not Found" };
  }

  const { seller } = lookup;
  const title = seller.businessName;
  const description =
    seller.description ||
    `Browse products from ${seller.businessName} on Ramgarh की Tokrie.`;
  const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/sellers/${seller.slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...buildSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      images: seller.profileImageUrl
        ? [{ url: seller.profileImageUrl, alt: seller.businessName }]
        : undefined,
    }),
  };
}

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // Resolve before any Suspense boundary so missing slugs return a real 404.
  const { slug } = await params;
  const lookup = await getSellerDetailBySlug(slug);

  if (lookup.status === "redirect") {
    permanentRedirect(`/sellers/${lookup.slug}`);
  }
  if (lookup.status === "not_found") {
    notFound();
  }

  const { seller } = lookup;
  const isVerifiedReal =
    seller.verification === "verified" && !seller.isDemo;

  const localBusinessSchema = isVerifiedReal
    ? {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: seller.businessName,
        url: `${env.NEXT_PUBLIC_APP_URL}/sellers/${seller.slug}`,
        description: seller.description ?? undefined,
        address: seller.localityName
          ? {
              "@type": "PostalAddress",
              addressLocality: seller.localityName,
              addressRegion: "Jharkhand",
              addressCountry: "IN",
            }
          : undefined,
      }
    : null;

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {localBusinessSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessSchema).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Local Sellers", href: "/sellers" },
          { label: seller.businessName },
        ]}
      />

      <section className="grid gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] lg:grid-cols-12 lg:p-8">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-beige-200 lg:col-span-4">
          <Image
            src={
              seller.profileImageUrl ?? "/images/placeholders/basket-weave.svg"
            }
            alt={`${seller.businessName} profile`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 33vw"
            className="object-contain"
          />
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            {seller.verification === "verified" ? (
              <Badge variant="verified">
                <BadgeCheck className="size-3" aria-hidden="true" />
                Verified Seller
              </Badge>
            ) : null}
            {seller.isDemo && showDemoBadges ? (
              <Badge variant="demo">Demo Seller</Badge>
            ) : null}
            {seller.localityName && seller.localitySlug ? (
              <Link
                href={`/localities/${seller.localitySlug}`}
                className="inline-flex items-center gap-1 rounded-full border border-beige-300 bg-cream-100 px-3 py-1 text-xs font-medium text-ink-800 hover:border-forest-700 hover:text-forest-700"
              >
                <MapPin className="size-3.5 text-terracotta-600" aria-hidden="true" />
                <span>{seller.localityName}</span>
              </Link>
            ) : null}
          </div>

          <h1 className="text-h1 text-ink-900">{seller.businessName}</h1>

          {seller.description ? (
            <p className="text-base text-ink-700">{seller.description}</p>
          ) : null}

          {seller.story ? (
            <div className="rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/35 p-4 text-sm leading-relaxed text-ink-700">
              {seller.story}
            </div>
          ) : null}

          <p className="text-sm font-medium text-forest-700 tabular-nums">
            {seller.productCount}{" "}
            {seller.productCount === 1 ? "active product" : "active products"}
          </p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-h2 text-ink-900">
            Products by {seller.businessName}
          </h2>
          {seller.productCount > seller.products.length ? (
            <Link
              href={`/shop?seller=${encodeURIComponent(seller.slug)}`}
              className="text-sm font-semibold text-forest-700 hover:underline underline-offset-4"
            >
              View all {seller.productCount} products →
            </Link>
          ) : null}
        </div>

        {seller.products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No active listings yet"
            description="This seller does not have active products listed at the moment."
            actionLabel="Browse all products"
            actionHref="/shop"
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {seller.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
