import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import { getCategoriesWithCounts } from "@/server/services/catalog";

const pageTitle = "Categories";
const pageDescription =
  "Explore all product categories and subcategories on Ramgarh की Tokrie.";
const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/categories`;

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

export default async function CategoriesPage() {
  const categories = await getCategoriesWithCounts();

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Categories" }]}
        />
        <div>
          <h1 className="text-h1 text-ink-900">Browse by Category</h1>
          <p className="mt-1.5 text-sm text-ink-600 sm:text-base">
            Explore staples, handicrafts, textiles, natural goods, and curated
            gifts.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <article
            key={cat.id}
            className="flex flex-col rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-start gap-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-beige-200">
                <Image
                  src={cat.imageUrl ?? "/images/placeholders/basket-weave.svg"}
                  alt={cat.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl text-ink-900">
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="hover:text-forest-700 hover:underline underline-offset-4"
                  >
                    {cat.name}
                  </Link>
                </h2>
                <p className="mt-0.5 text-xs font-medium text-ink-600 tabular-nums">
                  {cat.productCount}{" "}
                  {cat.productCount === 1 ? "product" : "products"}
                </p>
                {cat.description ? (
                  <p className="mt-1.5 line-clamp-2 text-sm text-ink-600">
                    {cat.description}
                  </p>
                ) : null}
              </div>
            </div>

            {cat.children.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-beige-300 pt-4">
                {cat.children.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/categories/${cat.slug}?sub=${encodeURIComponent(sub.slug)}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-full border border-beige-300 bg-cream-100 px-3 py-1 text-xs font-medium text-ink-900 hover:border-forest-700 hover:bg-forest-100/50"
                  >
                    <span>{sub.name}</span>
                    <span className="text-ink-600 tabular-nums">
                      ({sub.productCount})
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="mt-auto pt-4">
              <Link
                href={`/categories/${cat.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline underline-offset-4"
              >
                <span>Shop {cat.name}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
