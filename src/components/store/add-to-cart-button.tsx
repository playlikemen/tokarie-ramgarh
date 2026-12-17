"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/server/actions/cart";
import { setCartCount } from "./cart-store";

interface AddToCartButtonProps {
  variantId: string | null;
  productName: string;
  availableStock: number;
  className?: string;
}

export function AddToCartButton({
  variantId,
  productName,
  availableStock,
  className,
}: AddToCartButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const isOutOfStock = availableStock <= 0 || !variantId;

  async function handleAdd(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || !variantId || loading) return;

    setLoading(true);
    try {
      const res = await addToCartAction({ variantId, quantity: 1 });

      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }

      setCartCount(res.data.itemCount);
      toast.success(`${productName} added to cart`, {
        action: {
          label: "View cart",
          onClick: () => router.push("/cart"),
        },
      });
    } catch {
      toast.error("Unable to update cart right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (isOutOfStock) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled
        className={className ?? "w-full rounded-full"}
      >
        Out of stock
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      loading={loading}
      onClick={handleAdd}
      className={className ?? "w-full rounded-full"}
    >
      <ShoppingBag className="size-4" aria-hidden="true" />
      <span>Add to Cart</span>
    </Button>
  );
}
