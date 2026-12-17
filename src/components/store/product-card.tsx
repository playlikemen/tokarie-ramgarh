import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { Price } from "@/components/shared/price";
import { Rating } from "@/components/shared/rating";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "./add-to-cart-button";
import { WishlistButton } from "./wishlist-button";
import type { ProductCardItem } from "@/server/services/catalog";

interface ProductCardProps {
  product: ProductCardItem;
  href?: string;
  sellerHref?: string;
  showWishlist?: boolean;
  showAddToCart?: boolean;
  wishlistSlot?: React.ReactNode;
  addToCartSlot?: React.ReactNode;
  className?: string;
}

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export function ProductCard({
  product,
  href,
  sellerHref,
  showWishlist = true,
  showAddToCart = true,
  wishlistSlot,
  addToCartSlot,
  className,
}: ProductCardProps) {
  const resolvedHref = href ?? `/products/${product.slug}`;
  const resolvedSellerHref = sellerHref ?? `/sellers/${product.sellerSlug}`;
  const resolvedWishlistSlot = wishlistSlot ?? (
    <WishlistButton productId={product.id} productName={product.name} />
  );
  const resolvedAddToCartSlot = addToCartSlot ?? (
    <AddToCartButton
      variantId={product.defaultVariantId}
      productName={product.name}
      availableStock={product.availableStock}
    />
  );
  const isOutOfStock = product.availableStock <= 0;
  const isLowStock =
    !isOutOfStock && product.availableStock <= product.lowStockThreshold;

  const isNew = product.isNew;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] sm:rounded-[18px]",
        className,
      )}
    >
      <div className="relative m-1.5 mb-0 aspect-[4/5] overflow-hidden rounded-xl bg-beige-200/75 sm:m-2 sm:mb-0 sm:rounded-[14px]">
        <Link href={resolvedHref} className="relative block size-full">
          <Image
            src={product.imageUrl ?? "/images/placeholders/basket-weave.svg"}
            alt={product.imageAlt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              "object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]",
              isOutOfStock && "opacity-75",
            )}
          />
        </Link>

        {/* Top-left badges (max 2 to avoid crowding, clear of right wishlist button) */}
        <div className="pointer-events-none absolute top-2.5 right-14 left-2.5 flex flex-wrap gap-1.5">
          {isOutOfStock ? (
            <Badge variant="outline">Out of stock</Badge>
          ) : isLowStock ? (
            <Badge variant="warning">
              Only {product.availableStock} left
            </Badge>
          ) : product.isBestseller ? (
            <Badge variant="accent">Bestseller</Badge>
          ) : isNew ? (
            <Badge variant="default">New</Badge>
          ) : null}

          {product.isDemo && showDemoBadges ? (
            <Badge variant="demo">Demo</Badge>
          ) : null}
        </div>

        {showWishlist && resolvedWishlistSlot ? (
          <div className="absolute top-2.5 right-2.5">{resolvedWishlistSlot}</div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-600">
          {resolvedSellerHref ? (
            <Link
              href={resolvedSellerHref}
              className="inline-flex min-w-0 items-center gap-1 truncate hover:text-forest-700 hover:underline underline-offset-4"
            >
              <span className="truncate">{product.sellerName}</span>
              {product.sellerVerified ? (
                <BadgeCheck
                  className="size-3.5 shrink-0 text-forest-700"
                  aria-label="Verified seller"
                />
              ) : null}
            </Link>
          ) : (
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <span className="truncate">{product.sellerName}</span>
              {product.sellerVerified ? (
                <BadgeCheck
                  className="size-3.5 shrink-0 text-forest-700"
                  aria-label="Verified seller"
                />
              ) : null}
            </span>
          )}
        </div>

        <h3 className="font-sans text-sm leading-snug font-semibold text-ink-900 sm:text-base">
          <Link
            href={resolvedHref}
            className="line-clamp-2 hover:text-forest-700 hover:underline underline-offset-4"
          >
            {product.name}
          </Link>
        </h3>

        {product.originLocalityName ? (
          <p className="inline-flex items-center gap-1 text-xs text-ink-600">
            <MapPin className="size-3 shrink-0 text-terracotta-600" aria-hidden="true" />
            <span className="truncate">{product.originLocalityName}</span>
          </p>
        ) : null}

        {product.ratingCount > 0 ? (
          <Rating
            average={product.ratingAvg}
            count={product.ratingCount}
          />
        ) : null}

        <div className="mt-auto pt-1">
          <Price
            pricePaise={product.minPricePaise}
            mrpPaise={product.maxMrpPaise}
            size="sm"
          />
        </div>

        {showAddToCart && resolvedAddToCartSlot ? (
          <div className="pt-2">{resolvedAddToCartSlot}</div>
        ) : null}
      </div>
    </article>
  );
}
