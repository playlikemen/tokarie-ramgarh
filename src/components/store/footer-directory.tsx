"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTokrieLocale } from "@/components/store/locale-provider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CategorySummary } from "@/server/services/catalog";
import type { LocalitySummary } from "@/server/services/sellers";

interface FooterDirectoryProps {
  categories: CategorySummary[];
  localities: LocalitySummary[];
}

export function FooterDirectory({
  categories,
  localities,
}: FooterDirectoryProps) {
  const { t } = useTokrieLocale();

  const careLinks = [
    { href: "/about", label: t.footer.aboutUs },
    { href: "/faq", label: t.footer.faq },
    { href: "/shipping-policy", label: t.footer.shippingPolicy },
    { href: "/return-policy", label: t.footer.returnPolicy },
    { href: "/privacy", label: t.footer.privacyPolicy },
    { href: "/terms", label: t.footer.terms },
    { href: "/contact", label: t.footer.contactUs },
  ];

  const exploreLinks = [
    { href: "/shop", label: t.nav.shop },
    { href: "/sellers", label: t.footer.localSellers },
    { href: "/sell-with-us", label: t.footer.sellWithUs },
    { href: "/categories", label: t.nav.allCategories },
  ];

  return (
    <>
      {/* Mobile compact accordions to avoid a wall of footer links */}
      <div className="space-y-2.5 md:hidden">
        <details
          open
          className="group rounded-[var(--radius-md)] border border-forest-800 bg-forest-800/40 px-4 py-3"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold tracking-[0.06em] text-cream-100 uppercase">
            <span>{t.footer.exploreTab}</span>
            <ChevronDown
              className="size-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-cream-100/85">
            {exploreLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-cream-50 hover:underline underline-offset-4"
              >
                {item.label}
              </Link>
            ))}
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="truncate hover:text-cream-50 hover:underline underline-offset-4"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </details>

        <details className="group rounded-[var(--radius-md)] border border-forest-800 bg-forest-800/40 px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold tracking-[0.06em] text-cream-100 uppercase">
            <span>{t.footer.careTab}</span>
            <ChevronDown
              className="size-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-cream-100/85">
            {careLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-cream-50 hover:underline underline-offset-4"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </details>

        {localities.length > 0 ? (
          <details className="group rounded-[var(--radius-md)] border border-forest-800 bg-forest-800/40 px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold tracking-[0.06em] text-cream-100 uppercase">
              <span>{t.footer.blocksTab}</span>
              <ChevronDown
                className="size-4 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-3 flex flex-wrap gap-2">
              {localities.map((loc) => (
                <Link
                  key={loc.id}
                  href={`/localities/${loc.slug}`}
                  className="rounded-full border border-forest-700 px-3 py-1 text-xs text-cream-100/85 hover:bg-forest-800 hover:text-cream-50"
                >
                  {loc.name}
                </Link>
              ))}
            </div>
          </details>
        ) : null}
      </div>

      {/* Desktop interactive tabbed directory */}
      <div className="hidden md:block">
        <Tabs defaultValue="explore" className="w-full">
          <TabsList className="h-9 bg-forest-800/80 p-1 text-cream-100/80">
            <TabsTrigger
              value="explore"
              className="px-3 text-xs font-semibold text-cream-100/80 data-[state=active]:bg-cream-50 data-[state=active]:text-forest-900"
            >
              {t.footer.exploreTab}
            </TabsTrigger>
            <TabsTrigger
              value="care"
              className="px-3 text-xs font-semibold text-cream-100/80 data-[state=active]:bg-cream-50 data-[state=active]:text-forest-900"
            >
              {t.footer.careTab}
            </TabsTrigger>
            {localities.length > 0 ? (
              <TabsTrigger
                value="blocks"
                className="px-3 text-xs font-semibold text-cream-100/80 data-[state=active]:bg-cream-50 data-[state=active]:text-forest-900"
              >
                {t.footer.blocksTab}
              </TabsTrigger>
            ) : null}
          </TabsList>

          <TabsContent value="explore" className="mt-4">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-cream-100/60 uppercase">
                  {t.footer.categoriesHeading}
                </p>
                <ul className="mt-2.5 space-y-2 text-sm text-cream-100/85">
                  {categories.slice(0, 6).map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="hover:text-cream-50 hover:underline underline-offset-4"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-cream-100/60 uppercase">
                  {t.footer.marketplaceHeading}
                </p>
                <ul className="mt-2.5 space-y-2 text-sm text-cream-100/85">
                  {exploreLinks.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="hover:text-cream-50 hover:underline underline-offset-4"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="care" className="mt-4">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-cream-100/85">
              {careLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:text-cream-50 hover:underline underline-offset-4"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </TabsContent>

          {localities.length > 0 ? (
            <TabsContent value="blocks" className="mt-4">
              <p className="mb-3 text-xs text-cream-100/75">
                {t.footer.shopByBlock}
              </p>
              <div className="flex flex-wrap gap-2">
                {localities.map((loc) => (
                  <Link
                    key={loc.id}
                    href={`/localities/${loc.slug}`}
                    className="rounded-full border border-forest-700 bg-forest-800/40 px-3 py-1.5 text-xs font-medium text-cream-100/90 transition-colors hover:bg-forest-800 hover:text-cream-50"
                  >
                    {loc.name}
                  </Link>
                ))}
              </div>
            </TabsContent>
          ) : null}
        </Tabs>
      </div>
    </>
  );
}
