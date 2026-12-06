"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleWishlistAction } from "@/server/actions/wishlist";
import {
  setWishlistedLocal,
  useWishlistState,
} from "./wishlist-store";

interface WishlistButtonProps {
  productId: string;
  productName?: string;
  variant?: "icon" | "outline";
  className?: string;
}

export function WishlistButton({
  productId,
  productName,
  variant = "icon",
  className,
}: WishlistButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const state = useWishlistState();
  const [busy, setBusy] = useState(false);

  const wishlisted = state.ids.has(productId);

  async function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    if (state.hydrated && !state.signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }

    if (busy) return;
    setBusy(true);

    const optimisticNext = !wishlisted;
    setWishlistedLocal(productId, optimisticNext);

    const res = await toggleWishlistAction({ productId });
    setBusy(false);

    if (!res.ok) {
      setWishlistedLocal(productId, wishlisted);
      if (res.error.code === "UNAUTHENTICATED") {
        router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
        return;
      }
      toast.error(res.error.message);
      return;
    }

    setWishlistedLocal(productId, res.data.wishlisted);
    toast.success(
      res.data.wishlisted
        ? `${productName ?? "Item"} saved to wishlist`
        : `${productName ?? "Item"} removed from wishlist`,
    );
  }

  if (variant === "outline") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        aria-pressed={wishlisted}
        className={cn(
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-4 text-sm font-medium text-ink-900 transition-colors hover:bg-beige-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-60",
          wishlisted && "border-terracotta-500 bg-terracotta-50 text-terracotta-700",
          className,
        )}
      >
        <Heart
          className={cn("size-4", wishlisted && "fill-terracotta-600 text-terracotta-600")}
          aria-hidden="true"
        />
        <span>{wishlisted ? "Saved in Wishlist" : "Save to Wishlist"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-pressed={wishlisted}
      aria-label={
        wishlisted
          ? `Remove ${productName ?? "product"} from wishlist`
          : `Save ${productName ?? "product"} to wishlist`
      }
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full border border-beige-300 bg-cream-50/95 text-ink-700 shadow-xs transition-colors hover:border-terracotta-500 hover:text-terracotta-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-60",
        wishlisted && "border-terracotta-500 text-terracotta-600",
        className,
      )}
    >
      <Heart
        className={cn("size-4", wishlisted && "fill-terracotta-600 text-terracotta-600")}
        aria-hidden="true"
      />
    </button>
  );
}
