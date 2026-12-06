"use client";

import { useState } from "react";
import { Price } from "@/components/shared/price";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PdpVariant } from "@/server/services/pdp";
import { PdpCartActions } from "./pdp-cart-actions";
import { PincodeChecker } from "./pincode-checker";
import { WishlistButton } from "./wishlist-button";

interface PdpPurchasePanelProps {
  productId: string;
  productName: string;
  variants: PdpVariant[];
  showAddToCart?: boolean;
}

export function PdpPurchasePanel({
  productId,
  productName,
  variants,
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-beige-300 pb-4">
        <Price
          pricePaise={activeVariant.pricePaise}
          mrpPaise={activeVariant.mrpPaise}
          size="lg"
        />
        <span className="text-xs text-ink-600 tabular-nums">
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
        <div className="space-y-2">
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
                    "min-h-11 rounded-[var(--radius-md)] border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700",
                    selected
                      ? "border-forest-700 bg-forest-100/70 text-forest-800"
                      : "border-beige-300 bg-cream-50 text-ink-800 hover:bg-beige-200/70",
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

      <PincodeChecker />
    </div>
  );
}
