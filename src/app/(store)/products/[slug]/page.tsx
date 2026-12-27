import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, MapPin } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Rating } from "@/components/shared/rating";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { SectionHeader } from "@/components/shared/section-header";
import { PdpPurchasePanel } from "@/components/store/pdp-purchase-panel";
import { ProductCard } from "@/components/store/product-card";
import { ProductGallery } from "@/components/store/product-gallery";
import { RecentlyViewed } from "@/components/store/recently-viewed";
import { ReviewForm } from "@/components/store/review-form";
import { Badge } from "@/components/ui/badge";
import { env } from "@/env";
import { getSession } from "@/server/auth/guards";
import {
  getProductDetailBySlug,
  listActiveProductSlugs,
  type ProductDetail,
} from "@/server/services/pdp";
import { getUserReviewEligibility } from "@/server/services/reviews";

export async function generateStaticParams() {
  try {
    const slugs = await listActiveProductSlugs(100);
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lookup = await getProductDetailBySlug(slug);
  if (lookup.status !== "found") {
    return { title: "Product Not Found" };
  }

  const { product } = lookup;
  const title = product.seoTitle || product.name;
  const description =
    product.seoDescription ||
    product.shortDescription ||
    `Shop ${product.name} from ${product.seller.businessName} on Ramgarh की Tokrie.`;
  const primaryImage = product.images[0]?.url;

  return {
    title,
    description,
    robots:
      product.isDemo && env.NODE_ENV === "production"
        ? { index: false, follow: true }
        : undefined,
    alternates: {
      canonical: `${env.NEXT_PUBLIC_APP_URL}/products/${product.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: `${env.NEXT_PUBLIC_APP_URL}/products/${product.slug}`,
      images: primaryImage ? [{ url: primaryImage, alt: product.name }] : undefined,
    },
  };
}

async function ReviewFormSection({ productId }: { productId: string }) {
  const session = await getSession();
  if (!session) {
    return (
      <ReviewForm
        productId={productId}
        isSignedIn={false}
        alreadyReviewed={false}
        existingStatus={null}
        verifiedPurchase={false}
      />
    );
  }

  const eligibility = await getUserReviewEligibility(session.user.id, productId);
  return (
    <ReviewForm
      productId={productId}
      isSignedIn
      alreadyReviewed={eligibility.alreadyReviewed}
      existingStatus={eligibility.existingStatus}
      verifiedPurchase={eligibility.verifiedPurchase}
    />
  );
}

function buildJsonLd(product: ProductDetail) {
  const baseUrl = env.NEXT_PUBLIC_APP_URL;
  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const anyInStock = product.variants.some((v) => v.availableStock > 0);

  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description.slice(0, 300),
    sku: defaultVariant?.sku,
    image: product.images.map((img) =>
      img.url.startsWith("http") ? img.url : `${baseUrl}${img.url}`,
    ),
    brand: {
      "@type": "Brand",
      name: product.seller.businessName,
    },
    offers: defaultVariant
      ? {
          "@type": "Offer",
          url: `${baseUrl}/products/${product.slug}`,
          priceCurrency: "INR",
          price: (defaultVariant.pricePaise / 100).toFixed(2),
          availability: anyInStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        }
      : undefined,
  };

  if (product.ratingCount > 0) {
    productSchema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.ratingAvg,
      reviewCount: product.ratingCount,
    };
  }

  const breadcrumbItems = [
    { name: "Home", item: baseUrl },
    { name: "Shop", item: `${baseUrl}/shop` },
  ];
  if (product.category.parent) {
    breadcrumbItems.push({
      name: product.category.parent.name,
      item: `${baseUrl}/categories/${product.category.parent.slug}`,
    });
  }
  breadcrumbItems.push({
    name: product.category.name,
    item: `${baseUrl}/categories/${product.category.slug}`,
  });
  breadcrumbItems.push({
    name: product.name,
    item: `${baseUrl}/products/${product.slug}`,
  });

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems.map((entry, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: entry.name,
      item: entry.item,
    })),
  };

  return [productSchema, breadcrumbSchema];
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lookup = await getProductDetailBySlug(slug);

  if (lookup.status === "redirect") {
    permanentRedirect(`/products/${lookup.slug}`);
  }
  if (lookup.status === "not_found") {
    notFound();
  }

  const { product } = lookup;
  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const jsonLd = buildJsonLd(product);

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    ...(product.category.parent
      ? [
          {
            label: product.category.parent.name,
            href: `/categories/${product.category.parent.slug}`,
          },
        ]
      : []),
    {
      label: product.category.name,
      href: `/categories/${product.category.slug}`,
    },
    { label: product.name },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 pt-6 pb-20 sm:px-6 sm:pt-8 sm:pb-24 lg:px-8 lg:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <Breadcrumbs items={crumbs} />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.isBestseller ? (
              <Badge variant="accent">Bestseller</Badge>
            ) : null}
            {product.isFeatured ? (
              <Badge variant="default">Featured</Badge>
            ) : null}
            {product.isDemo && showDemoBadges ? (
              <Badge variant="demo">Demo Listing</Badge>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-600">
              <Link
                href={`/sellers/${product.seller.slug}`}
                className="inline-flex items-center gap-1.5 font-medium text-ink-800 hover:text-forest-700 hover:underline underline-offset-4"
              >
                <span>{product.seller.businessName}</span>
                {product.seller.verification === "verified" ? (
                  <BadgeCheck
                    className="size-4 text-forest-700"
                    aria-label="Verified seller"
                  />
                ) : null}
              </Link>

              {product.originLocality ? (
                <Link
                  href={`/localities/${product.originLocality.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-700 hover:underline underline-offset-4"
                >
                  <MapPin className="size-3.5" aria-hidden="true" />
                  <span>Origin: {product.originLocality.name}</span>
                </Link>
              ) : null}
            </div>

            <h1 className="text-h1 text-ink-900">{product.name}</h1>

            {product.shortDescription ? (
              <p className="text-base text-ink-600">{product.shortDescription}</p>
            ) : null}

            <div className="pt-1">
              <Rating
                average={product.ratingAvg}
                count={product.ratingCount}
                showEmptyLabel
              />
            </div>
          </div>

          <PdpPurchasePanel
            productId={product.id}
            productName={product.name}
            variants={product.variants}
            externalLinks={product.externalLinks}
            showAddToCart
          />
        </div>
      </div>

      {/* Product Details & Specifications */}
      <div className="grid gap-8 border-t border-beige-300 pt-10 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <h2 className="text-h3 text-ink-900">About this product</h2>
          {product.description ? (
            <SafeMarkdown content={product.description} />
          ) : (
            <p className="text-sm text-ink-600">No detailed description provided yet.</p>
          )}
          {product.originLocality?.note ? (
            <p className="rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 px-4 py-3 text-xs text-ink-700">
              <strong className="font-semibold text-ink-900">Origin note:</strong>{" "}
              {product.originLocality.note}
            </p>
          ) : null}
        </section>

        <aside className="space-y-6 lg:col-span-5">
          {product.specifications.length > 0 ? (
            <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5">
              <h2 className="font-display text-lg text-ink-900">
                Specifications
              </h2>
              <dl className="mt-3 divide-y divide-beige-300 text-sm">
                {product.specifications.map((spec, idx) => (
                  <div
                    key={`${spec.label}-${idx}`}
                    className="flex items-start justify-between gap-4 py-2.5"
                  >
                    <dt className="text-ink-600">{spec.label}</dt>
                    <dd className="text-right font-medium text-ink-900">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          <div className="rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-start gap-3.5">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-beige-300 bg-beige-200 ring-2 ring-terracotta-600/15">
                <Image
                  src={
                    product.seller.profileImageUrl ??
                    "/images/placeholders/basket-weave.svg"
                  }
                  alt={product.seller.businessName}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/sellers/${product.seller.slug}`}
                    className="font-display text-base text-ink-900 hover:text-forest-700 hover:underline underline-offset-4"
                  >
                    {product.seller.businessName}
                  </Link>
                  {product.seller.verification === "verified" ? (
                    <Badge variant="verified">Verified</Badge>
                  ) : null}
                </div>
                {product.seller.localityName && product.seller.localitySlug ? (
                  <p className="text-xs text-ink-600">
                    Based in{" "}
                    <Link
                      href={`/localities/${product.seller.localitySlug}`}
                      className="font-medium text-forest-700 hover:underline"
                    >
                      {product.seller.localityName}
                    </Link>
                  </p>
                ) : null}
                {product.seller.description ? (
                  <p className="line-clamp-2 text-xs text-ink-600">
                    {product.seller.description}
                  </p>
                ) : null}
                <div className="pt-1">
                  <Link
                    href={`/sellers/${product.seller.slug}`}
                    className="text-xs font-semibold text-forest-700 hover:underline underline-offset-4"
                  >
                    View all products by this seller →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Reviews */}
      <section id="reviews" className="space-y-6 border-t border-beige-300 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow text-terracotta-600">Customer Reviews</p>
            <h2 className="text-h2 text-ink-900">Reviews & Feedback</h2>
          </div>
          <Rating
            average={product.ratingAvg}
            count={product.ratingCount}
            showEmptyLabel
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {product.reviews.length === 0 ? (
              <div className="rounded-[var(--radius-md)] border border-dashed border-beige-300 bg-cream-50 p-6 text-sm text-ink-600">
                No approved reviews for this product yet. Verified buyers can be
                the first to share feedback.
              </div>
            ) : (
              product.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="space-y-2 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Rating average={rev.rating} count={1} />
                      <h3 className="font-sans text-sm font-semibold text-ink-900">
                        {rev.title}
                      </h3>
                    </div>
                    {rev.verifiedPurchase ? (
                      <Badge variant="verified">Verified Purchase</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-ink-700">
                    {rev.body}
                  </p>
                  <p className="text-xs text-ink-500">
                    By {rev.authorName} · {formatDate(rev.createdAt)}
                  </p>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <Suspense
              fallback={
                <div className="h-52 animate-pulse rounded-[var(--radius-md)] bg-beige-200" />
              }
            >
              <ReviewFormSection productId={product.id} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {product.relatedProducts.length > 0 ? (
        <section className="space-y-6 border-t border-beige-300 pt-10">
          <SectionHeader
            eyebrow="More in Category"
            title={`More in ${product.category.name}`}
            href={`/categories/${product.category.slug}`}
            linkLabel="Browse category"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      ) : null}

      <RecentlyViewed
        current={{
          slug: product.slug,
          name: product.name,
          imageUrl: product.images[0]?.url ?? null,
          pricePaise: defaultVariant?.pricePaise ?? product.minPricePaise,
          mrpPaise: defaultVariant?.mrpPaise ?? product.maxMrpPaise,
          sellerName: product.seller.businessName,
        }}
      />
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-5 w-64 animate-pulse rounded bg-beige-200" />
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-[var(--radius-lg)] bg-beige-200" />
            <div className="space-y-4">
              <div className="h-10 w-3/4 animate-pulse rounded bg-beige-200" />
              <div className="h-8 w-1/3 animate-pulse rounded bg-beige-200" />
              <div className="h-32 animate-pulse rounded bg-beige-200" />
            </div>
          </div>
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
