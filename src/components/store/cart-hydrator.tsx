import { getSession } from "@/server/auth/guards";
import { getCartCount, readGuestCartToken } from "@/server/services/cart";
import { CartHydratorClient } from "./cart-hydrator-client";

export async function CartHydrator() {
  let count = 0;
  try {
    const [session, guestToken] = await Promise.all([
      getSession(),
      readGuestCartToken(),
    ]);

    count = await getCartCount({
      userId: session?.user.id,
      guestToken: session ? null : guestToken,
    });
  } catch {
    count = 0;
  }

  return <CartHydratorClient count={count} />;
}
