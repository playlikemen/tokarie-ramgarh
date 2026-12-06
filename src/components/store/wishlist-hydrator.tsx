import { getSession } from "@/server/auth/guards";
import { getWishlistProductIds } from "@/server/services/wishlist";
import { WishlistHydratorClient } from "./wishlist-hydrator-client";

export async function WishlistHydrator() {
  const session = await getSession();
  if (!session) {
    return <WishlistHydratorClient isSignedIn={false} ids={[]} />;
  }

  const ids = await getWishlistProductIds(session.user.id);
  return <WishlistHydratorClient isSignedIn ids={ids} />;
}
