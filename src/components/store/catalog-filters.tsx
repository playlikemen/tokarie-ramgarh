"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  buildCatalogHref,
  type CatalogFilters,
  type CatalogSort,
} from "@/lib/catalog-filters";
import type { CatalogFacetOption } from "@/server/services/catalog";

interface FilterControlsProps {
  basePath: string;
  filters: CatalogFilters;
  categories: CatalogFacetOption[];
  sellers: CatalogFacetOption[];
  localities: CatalogFacetOption[];
  lockedCategorySlug?: string;
  onAfterNavigate?: () => void;
}

function FilterFormBody({
  basePath,
  filters,
  categories,
  sellers,
  localities,
  lockedCategorySlug,
  onAfterNavigate,
}: FilterControlsProps) {
  const router = useRouter();
  const [minPrice, setMinPrice] = useState(
    filters.min !== undefined ? String(filters.min) : "",
  );
  const [maxPrice, setMaxPrice] = useState(
    filters.max !== undefined ? String(filters.max) : "",
  );
  const [inStock, setInStock] = useState(Boolean(filters.inStock));
  const [selectedCategory, setSelectedCategory] = useState(
    lockedCategorySlug ?? filters.category ?? "",
  );
  const [selectedSeller, setSelectedSeller] = useState(filters.seller ?? "");
  const [selectedLocality, setSelectedLocality] = useState(
    filters.locality ?? "",
  );
  const [selectedDiscount, setSelectedDiscount] = useState(
    filters.discount !== undefined ? String(filters.discount) : "",
  );
  const [selectedRating, setSelectedRating] = useState(
    filters.rating !== undefined ? String(filters.rating) : "",
  );

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const minVal = minPrice.trim() ? Number(minPrice) : undefined;
    const maxVal = maxPrice.trim() ? Number(maxPrice) : undefined;

    const href = buildCatalogHref(basePath, {
      ...filters,
      category: lockedCategorySlug ? undefined : selectedCategory || undefined,
      sub: lockedCategorySlug ? filters.sub : undefined,
      min: minVal !== undefined && Number.isFinite(minVal) && minVal >= 0 ? Math.floor(minVal) : undefined,
      max: maxVal !== undefined && Number.isFinite(maxVal) && maxVal >= 0 ? Math.floor(maxVal) : undefined,
      inStock: inStock ? true : undefined,
      seller: selectedSeller || undefined,
      locality: selectedLocality || undefined,
      discount: selectedDiscount ? Number(selectedDiscount) : undefined,
      rating: selectedRating ? Number(selectedRating) : undefined,
      page: 1,
    });
    onAfterNavigate?.();
    router.push(href);
  }

  return (
    <form onSubmit={applyFilters} className="space-y-6 text-sm">
      <div className="space-y-2">
        <Label className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
          Availability
        </Label>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2.5">
          <Checkbox
            checked={inStock}
            onCheckedChange={(v) => setInStock(Boolean(v))}
          />
          <span className="font-medium text-ink-900">In stock only</span>
        </label>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
          Price range (₹)
        </Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min ₹"
            aria-label="Minimum price in rupees"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Max ₹"
            aria-label="Maximum price in rupees"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>
      </div>

      {!lockedCategorySlug && categories.length > 0 ? (
        <div className="space-y-2">
          <Label
            htmlFor="filter-category"
            className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase"
          >
            Category
          </Label>
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {sellers.length > 0 ? (
        <div className="space-y-2">
          <Label
            htmlFor="filter-seller"
            className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase"
          >
            Seller
          </Label>
          <select
            id="filter-seller"
            value={selectedSeller}
            onChange={(e) => setSelectedSeller(e.target.value)}
            className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900"
          >
            <option value="">All sellers</option>
            {sellers.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.count})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {localities.length > 0 ? (
        <div className="space-y-2">
          <Label
            htmlFor="filter-locality"
            className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase"
          >
            Locality
          </Label>
          <select
            id="filter-locality"
            value={selectedLocality}
            onChange={(e) => setSelectedLocality(e.target.value)}
            className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900"
          >
            <option value="">All localities</option>
            {localities.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name} ({l.count})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label
          htmlFor="filter-discount"
          className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase"
        >
          Discount
        </Label>
        <select
          id="filter-discount"
          value={selectedDiscount}
          onChange={(e) => setSelectedDiscount(e.target.value)}
          className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900"
        >
          <option value="">Any discount</option>
          <option value="1">Any sale (1%+ off)</option>
          <option value="10">10% off or more</option>
          <option value="20">20% off or more</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label
          htmlFor="filter-rating"
          className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase"
        >
          Minimum rating
        </Label>
        <select
          id="filter-rating"
          value={selectedRating}
          onChange={(e) => setSelectedRating(e.target.value)}
          className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900"
        >
          <option value="">Any rating</option>
          <option value="4">4★ &amp; above</option>
          <option value="3">3★ &amp; above</option>
        </select>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="primary" className="flex-1">
          Apply filters
        </Button>
        <Button asChild variant="outline">
          <Link
            href={filters.q ? `${basePath}?q=${encodeURIComponent(filters.q)}` : basePath}
            onClick={onAfterNavigate}
          >
            Clear
          </Link>
        </Button>
      </div>
    </form>
  );
}

export function FilterSidebar(props: FilterControlsProps) {
  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-20 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
        <h2 className="font-display text-lg text-ink-900">Filters</h2>
        <div className="mt-4">
          <FilterFormBody
            key={buildCatalogHref(props.basePath, props.filters)}
            {...props}
          />
        </div>
      </div>
    </aside>
  );
}

export function FilterDrawer(props: FilterControlsProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" className="lg:hidden">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <span>Filters</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filter products</SheetTitle>
          <SheetDescription>
            Refine products by price, availability, seller, and locality.
          </SheetDescription>
        </SheetHeader>
        <div className="p-4">
          <FilterFormBody
            key={buildCatalogHref(props.basePath, props.filters)}
            {...props}
            onAfterNavigate={() => setOpen(false)}
          />
        </div>
        <SheetFooter className="sr-only" />
      </SheetContent>
    </Sheet>
  );
}

export function SortSelect({
  basePath,
  filters,
  hasQuery,
}: {
  basePath: string;
  filters: CatalogFilters;
  hasQuery?: boolean;
}) {
  const router = useRouter();
  const currentSort =
    !hasQuery && filters.sort === "relevance" ? "newest" : filters.sort;

  return (
    <div className="flex items-center gap-2">
      <Label
        htmlFor="catalog-sort"
        className="text-xs font-medium whitespace-nowrap text-ink-600"
      >
        Sort by
      </Label>
      <div className="relative">
        <select
          id="catalog-sort"
          value={currentSort}
          onChange={(e) => {
            const href = buildCatalogHref(basePath, {
              ...filters,
              sort: e.target.value as CatalogSort,
              page: 1,
            });
            router.push(href);
          }}
          className="h-11 appearance-none rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 pr-9 pl-3 text-sm font-medium text-ink-900 transition-colors focus:border-forest-700 focus:outline-none"
        >
          {hasQuery ? <option value="relevance">Relevance</option> : null}
          <option value="newest">Newest first</option>
          <option value="popular">Popularity</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-500"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function ActiveFilterChips({
  basePath,
  filters,
  lockedCategorySlug,
}: {
  basePath: string;
  filters: CatalogFilters;
  lockedCategorySlug?: string;
}) {
  const chips: Array<{ label: string; href: string }> = [];

  if (filters.q) {
    chips.push({
      label: `Search: "${filters.q}"`,
      href: buildCatalogHref(basePath, { ...filters, q: undefined, page: 1 }),
    });
  }
  if (!lockedCategorySlug && filters.category) {
    chips.push({
      label: `Category: ${filters.category}`,
      href: buildCatalogHref(basePath, {
        ...filters,
        category: undefined,
        sub: undefined,
        page: 1,
      }),
    });
  }
  if (filters.sub) {
    chips.push({
      label: `Subcategory: ${filters.sub}`,
      href: buildCatalogHref(basePath, { ...filters, sub: undefined, page: 1 }),
    });
  }
  if (filters.min !== undefined || filters.max !== undefined) {
    chips.push({
      label: `Price: ₹${filters.min ?? 0} – ${filters.max !== undefined ? `₹${filters.max}` : "Any"}`,
      href: buildCatalogHref(basePath, {
        ...filters,
        min: undefined,
        max: undefined,
        page: 1,
      }),
    });
  }
  if (filters.inStock) {
    chips.push({
      label: "In stock only",
      href: buildCatalogHref(basePath, {
        ...filters,
        inStock: undefined,
        page: 1,
      }),
    });
  }
  if (filters.seller) {
    chips.push({
      label: `Seller: ${filters.seller}`,
      href: buildCatalogHref(basePath, {
        ...filters,
        seller: undefined,
        page: 1,
      }),
    });
  }
  if (filters.locality) {
    chips.push({
      label: `Locality: ${filters.locality}`,
      href: buildCatalogHref(basePath, {
        ...filters,
        locality: undefined,
        page: 1,
      }),
    });
  }
  if (filters.discount !== undefined) {
    chips.push({
      label: `${filters.discount}%+ off`,
      href: buildCatalogHref(basePath, {
        ...filters,
        discount: undefined,
        page: 1,
      }),
    });
  }
  if (filters.rating !== undefined) {
    chips.push({
      label: `${filters.rating}★ & above`,
      href: buildCatalogHref(basePath, {
        ...filters,
        rating: undefined,
        page: 1,
      }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-beige-300 bg-cream-50 px-3 py-1 text-xs font-medium text-ink-900 hover:border-forest-700 hover:bg-beige-200"
        >
          <span>{chip.label}</span>
          <X className="size-3 text-ink-500" aria-hidden="true" />
        </Link>
      ))}
      <Link
        href={basePath}
        className="text-xs font-semibold text-forest-700 hover:underline underline-offset-4"
      >
        Clear all
      </Link>
    </div>
  );
}
