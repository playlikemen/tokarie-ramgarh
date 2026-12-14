import { getSession } from "@/server/auth/guards";
import { getWishlistProductIds } from "@/server/services/wishlist";
import { WishlistHydratorClient } from "./wishlist-hydrator-client";

export async function WishlistHydrator() {
  let isSignedIn = false;
  let ids: string[] = [];

  try {
    const session = await getSession();
    if (session) {
      isSignedIn = true;
      ids = await getWishlistProductIds(session.user.id);
    }
  } catch {
    isSignedIn = false;
    ids = [];
  }

  return <WishlistHydratorClient isSignedIn={isSignedIn} ids={ids} />;
}
