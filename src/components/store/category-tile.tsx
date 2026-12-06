import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CategorySummary } from "@/server/services/catalog";

interface CategoryTileProps {
  category: CategorySummary;
  href?: string;
  className?: string;
}

export function CategoryTile({
  category,
  href,
  className,
}: CategoryTileProps) {
  const targetHref = href ?? `/categories/${category.slug}`;
  return (
    <Link
      href={targetHref}
      className={cn(
        "group flex items-center gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-3.5 shadow-[var(--shadow-card)] transition-shadow duration-150 hover:border-forest-500/50 hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
        <Image
          src={category.imageUrl ?? "/images/placeholders/basket-weave.svg"}
          alt={category.name}
          fill
          sizes="64px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-sans text-sm font-semibold text-ink-900 group-hover:text-forest-700 sm:text-base">
          <span className="line-clamp-1">{category.name}</span>
        </h3>
        <p className="mt-0.5 text-xs text-ink-600 tabular-nums">
          {category.productCount}{" "}
          {category.productCount === 1 ? "product" : "products"}
        </p>
      </div>
      <ArrowRight
        className="size-4 shrink-0 text-ink-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-forest-700"
        aria-hidden="true"
      />
    </Link>
  );
}
