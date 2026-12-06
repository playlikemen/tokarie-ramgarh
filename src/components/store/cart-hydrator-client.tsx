"use client";

import { useEffect } from "react";
import { hydrateCartCount } from "./cart-store";

export function CartHydratorClient({ count }: { count: number }) {
  useEffect(() => {
    hydrateCartCount(count);
  }, [count]);

  return null;
}
