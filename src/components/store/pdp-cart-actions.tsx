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
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        type="button"
        variant="primary"
        size="lg"
        loading={adding}
        onClick={handleAddToCart}
      >
        <ShoppingBag className="size-4" aria-hidden="true" />
        <span>Add to Cart</span>
      </Button>

      <Button
        type="button"
        variant="accent"
        size="lg"
        onClick={handleBuyNow}
      >
        <span>Buy Now</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
