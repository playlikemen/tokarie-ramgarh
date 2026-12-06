"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { action } from "@/server/action";
import { requireUser } from "@/server/auth/guards";
import { getClientIpFromHeaders } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import {
  listWishlistProducts,
  toggleWishlistItem,
} from "@/server/services/wishlist";
import { toggleWishlistSchema } from "@/server/validators/wishlist";

export const toggleWishlistAction = action(
  toggleWishlistSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("wishlist.toggle", `${user.id}:${ip}`, {
      limit: 60,
      windowSeconds: 60,
    });

    const result = await toggleWishlistItem(user.id, input.productId);
    revalidatePath("/wishlist");
    return result;
  },
);

export const listWishlistAction = action(z.object({}).strict(), async () => {
  const user = await requireUser();
  return listWishlistProducts(user.id);
});
