"use client";

import { useEffect } from "react";
import { hydrateWishlistStore } from "./wishlist-store";

interface WishlistHydratorClientProps {
  isSignedIn: boolean;
  ids: string[];
}

export function WishlistHydratorClient({
  isSignedIn,
  ids,
}: WishlistHydratorClientProps) {
  useEffect(() => {
    hydrateWishlistStore(isSignedIn, ids);
  }, [isSignedIn, ids]);

  return null;
}
