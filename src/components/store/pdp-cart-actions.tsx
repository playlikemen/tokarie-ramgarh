"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/server/actions/cart";
import type { PdpVariant } from "@/server/services/pdp";
import { setCartCount } from "./cart-store";

interface PdpCartActionsProps {
  variant: PdpVariant;
  quantity: number;
  productName: string;
}

export function PdpCartActions({
  variant,
  quantity,
  productName,
}: PdpCartActionsProps) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  const isOutOfStock = variant.availableStock <= 0;

  async function handleAddToCart() {
    if (isOutOfStock || adding) return;
    setAdding(true);
    try {
      const res = await addToCartAction({
        variantId: variant.id,
        quantity,
      });

      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }

      setCartCount(res.data.itemCount);
      toast.success(`${productName} (${variant.name}) added to cart`, {
        action: {
          label: "View cart",
          onClick: () => router.push("/cart"),
        },
      });
    } catch {
      toast.error("Unable to add item to cart right now. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  function handleBuyNow() {
    if (isOutOfStock) return;
    router.push(
      `/checkout?buyNow=${encodeURIComponent(`${variant.id}:${quantity}`)}`,
    );
  }

  if (isOutOfStock) {
    return (
      <div className="rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/50 px-4 py-3 text-sm font-medium text-ink-600">
        This option is currently out of stock. Select another option or save to
        your wishlist.
      </div>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-beige-300 bg-cream-50/98 px-3 py-2 shadow-[0_-4px_16px_rgba(11,42,30,0.08)] backdrop-blur-md lg:static lg:z-auto lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
      <div className="mx-auto grid max-w-lg grid-cols-2 gap-2.5 sm:gap-3 lg:max-w-none">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          loading={adding}
          onClick={handleAddToCart}
          className="min-h-11 rounded-full border border-terracotta-600/35 bg-terracotta-100/80 font-semibold text-terracotta-700 hover:bg-terracotta-100"
        >
          <ShoppingBag className="size-4" aria-hidden="true" />
          <span>Add to Cart</span>
        </Button>

        <Button
          type="button"
          variant="accent"
          size="lg"
          onClick={handleBuyNow}
          className="min-h-11 rounded-full bg-terracotta-600 font-semibold text-cream-50 hover:bg-terracotta-700"
        >
          <span>Buy Now</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
