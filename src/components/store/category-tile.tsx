import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CategorySummary } from "@/server/services/catalog";

interface CategoryTileProps {
  category: CategorySummary;
  href?: string;
  variant?: "row" | "circle";
  className?: string;
}

export function CategoryTile({
  category,
  href,
  variant = "row",
  className,
}: CategoryTileProps) {
  const targetHref = href ?? `/categories/${category.slug}`;

  if (variant === "circle") {
    return (
      <Link
        href={targetHref}
        className={cn(
          "group flex min-w-0 flex-col items-center gap-2 rounded-[16px] p-2 text-center transition-colors hover:bg-beige-200/50 focus-visible:outline-2 focus-visible:outline-forest-700",
          className,
        )}
      >
        <div className="relative size-18 overflow-hidden rounded-full border-2 border-beige-300 bg-cream-50 shadow-[var(--shadow-card)] ring-2 ring-transparent transition-all duration-150 group-hover:border-terracotta-600 group-hover:ring-terracotta-100 sm:size-20">
          <Image
            src={category.imageUrl ?? "/images/placeholders/basket-weave.svg"}
            alt={category.name}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-200 group-hover:scale-105"
          />
        </div>
        <div className="min-w-0 space-y-0.5">
          <h3 className="font-sans text-xs font-semibold text-ink-900 group-hover:text-terracotta-700 sm:text-sm">
            <span className="line-clamp-1">{category.name}</span>
          </h3>
          <p className="text-[11px] text-ink-600 tabular-nums">
            {category.productCount}{" "}
            {category.productCount === 1 ? "item" : "items"}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={targetHref}
      className={cn(
        "group flex items-center gap-4 rounded-[16px] border border-beige-300 bg-cream-50 p-3.5 shadow-[var(--shadow-card)] transition-all duration-150 hover:border-terracotta-500/60 hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-beige-300 bg-beige-200">
        <Image
          src={category.imageUrl ?? "/images/placeholders/basket-weave.svg"}
          alt={category.name}
          fill
          sizes="64px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-sans text-sm font-semibold text-ink-900 group-hover:text-terracotta-700 sm:text-base">
          <span className="line-clamp-1">{category.name}</span>
        </h3>
        <p className="mt-0.5 text-xs text-ink-600 tabular-nums">
          {category.productCount}{" "}
          {category.productCount === 1 ? "product" : "products"}
        </p>
      </div>
      <ArrowRight
        className="size-4 shrink-0 text-ink-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-terracotta-700"
        aria-hidden="true"
      />
    </Link>
  );
}
