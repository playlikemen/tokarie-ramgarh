import { getSession } from "@/server/auth/guards";
import { getCartCount, readGuestCartToken } from "@/server/services/cart";
import { CartHydratorClient } from "./cart-hydrator-client";

export async function CartHydrator() {
  const [session, guestToken] = await Promise.all([
    getSession(),
    readGuestCartToken(),
  ]);

  const count = await getCartCount({
    userId: session?.user.id,
    guestToken: session ? null : guestToken,
  });

  return <CartHydratorClient count={count} />;
}
