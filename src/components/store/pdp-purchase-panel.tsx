"use client";

import { useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Price } from "@/components/shared/price";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExternalBuyLink } from "@/server/db/schema/catalog";
import type { PdpVariant } from "@/server/services/pdp";
import { PdpCartActions } from "./pdp-cart-actions";
import { PincodeChecker } from "./pincode-checker";
import { WishlistButton } from "./wishlist-button";

interface PdpPurchasePanelProps {
  productId: string;
  productName: string;
  variants: PdpVariant[];
  externalLinks?: ExternalBuyLink[];
  showAddToCart?: boolean;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function PdpPurchasePanel({
  productId,
  productName,
  variants,
  externalLinks = [],
  showAddToCart = true,
}: PdpPurchasePanelProps) {
  const defaultVariant =
    variants.find((v) => v.isDefault) ?? variants[0] ?? null;

  const [selectedId, setSelectedId] = useState<string | null>(
    defaultVariant?.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);

  const activeVariant =
    variants.find((v) => v.id === selectedId) ?? defaultVariant;

  if (!activeVariant) {
    return (
      <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 text-sm text-ink-600">
        No active variants are currently available for this product.
      </div>
    );
  }

  const isOutOfStock = activeVariant.availableStock <= 0;
  const isLowStock =
    !isOutOfStock &&
    activeVariant.availableStock <= activeVariant.lowStockThreshold;
  const maxSelectableQty = Math.max(
    1,
    Math.min(20, activeVariant.availableStock),
  );
  const clampedQty = Math.min(quantity, maxSelectableQty);
  const safeExternalLinks = externalLinks.filter(
    (link) => link.platform.trim() !== "" && isSafeHttpUrl(link.url),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3 rounded-[18px] border border-beige-300/80 bg-beige-200/45 px-4 py-3.5">
        <Price
          pricePaise={activeVariant.pricePaise}
          mrpPaise={activeVariant.mrpPaise}
          size="lg"
        />
        <span className="text-xs font-medium text-ink-600 tabular-nums">
          SKU: {activeVariant.sku}
        </span>
      </div>

      {/* Stock indicator */}
      <div className="flex flex-wrap items-center gap-2">
        {isOutOfStock ? (
          <Badge variant="outline">Out of stock</Badge>
        ) : isLowStock ? (
          <Badge variant="warning">
            Only {activeVariant.availableStock} left in stock
          </Badge>
        ) : (
          <Badge variant="verified">
            In stock ({activeVariant.availableStock} available)
          </Badge>
        )}
        {activeVariant.weightGrams ? (
          <span className="text-xs text-ink-600 tabular-nums">
            Net weight: {activeVariant.weightGrams} g
          </span>
        ) : null}
      </div>

      {/* Variant selector */}
      {variants.length > 1 ? (
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-ink-900">
            Select option:{" "}
            <span className="font-normal text-ink-700">
              {activeVariant.name}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const selected = variant.id === activeVariant.id;
              const oos = variant.availableStock <= 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(variant.id);
                    setQuantity(1);
                  }}
                  aria-pressed={selected}
                  className={cn(
                    "min-h-11 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-600",
                    selected
                      ? "border-2 border-terracotta-600 bg-terracotta-100/65 text-ink-900 shadow-xs"
                      : "border-beige-300 bg-cream-50 text-ink-800 hover:border-terracotta-600/40 hover:bg-beige-200/70",
                    oos && "opacity-60",
                  )}
                >
                  <span>{variant.name}</span>
                  {oos ? (
                    <span className="ml-1.5 text-xs text-ink-500">
                      (Out of stock)
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-sm text-ink-700">
          Pack / Variant:{" "}
          <span className="font-medium text-ink-900">{activeVariant.name}</span>
        </p>
      )}

      {/* Quantity & Wishlist Row (Add to Cart & Buy Now stay hidden until Phase 07) */}
      <div className="flex flex-wrap items-center gap-3">
        {!isOutOfStock ? (
          <QuantityStepper
            value={clampedQty}
            min={1}
            max={maxSelectableQty}
            onChange={setQuantity}
            label="Order quantity"
          />
        ) : null}

        <WishlistButton
          productId={productId}
          productName={productName}
          variant="outline"
        />
      </div>

      {showAddToCart ? (
        <div className="pt-1">
          <PdpCartActions
            variant={activeVariant}
            quantity={clampedQty}
            productName={productName}
          />
        </div>
      ) : null}

      {safeExternalLinks.length > 0 ? (
        <div className="space-y-2.5 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-800 uppercase">
            <ShieldCheck className="size-4 text-forest-700" aria-hidden="true" />
            <span>Also buy on trusted platforms</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {safeExternalLinks.map((link, idx) => (
              <a
                key={`${link.platform}-${idx}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-beige-300 bg-white px-3.5 py-2 text-sm font-semibold text-ink-900 shadow-2xs transition-colors hover:border-forest-700 hover:bg-forest-100/50 hover:text-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
              >
                <span>Buy on {link.platform}</span>
                <ExternalLink className="size-3.5 text-ink-500" aria-hidden="true" />
              </a>
            ))}
          </div>
          <p className="text-xs text-ink-600">
            Official verified store links for buyers who prefer ordering via
            partner marketplaces.
          </p>
        </div>
      ) : null}

      <PincodeChecker />
    </div>
  );
}
