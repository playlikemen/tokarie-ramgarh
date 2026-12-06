"use server";

import { revalidatePath } from "next/cache";
import { action } from "@/server/action";
import { getSession } from "@/server/auth/guards";
import {
  addToCartItem,
  applyCartCoupon,
  clearGuestCartCookie,
  mergeGuestCartToUser,
  readGuestCartToken,
  removeCartCoupon,
  removeCartItemByVariant,
  setGuestCartCookie,
  updateCartItemQty,
  type CartIdentity,
} from "@/server/services/cart";
import {
  addToCartSchema,
  applyCouponSchema,
  removeCartItemSchema,
  removeCouponSchema,
  updateCartItemSchema,
} from "@/server/validators/cart";

async function resolveCartIdentity(): Promise<CartIdentity> {
  const [session, guestToken] = await Promise.all([
    getSession(),
    readGuestCartToken(),
  ]);

  if (session) {
    if (guestToken) {
      const merged = await mergeGuestCartToUser(session.user.id, guestToken);
      if (merged) {
        await clearGuestCartCookie();
      }
    }
    return { userId: session.user.id };
  }

  return { guestToken };
}

export const addToCartAction = action(addToCartSchema, async (input) => {
  const identity = await resolveCartIdentity();
  const result = await addToCartItem(identity, input);
  if (result.newGuestToken) {
    await setGuestCartCookie(result.newGuestToken);
  }
  revalidatePath("/cart");
  return {
    cartId: result.cartId,
    itemCount: result.itemCount,
    quote: result.quote,
  };
});

export const updateCartItemAction = action(
  updateCartItemSchema,
  async (input) => {
    const identity = await resolveCartIdentity();
    const view = await updateCartItemQty(identity, input);
    revalidatePath("/cart");
    return view;
  },
);

export const removeCartItemAction = action(
  removeCartItemSchema,
  async (input) => {
    const identity = await resolveCartIdentity();
    const view = await removeCartItemByVariant(identity, input.variantId);
    revalidatePath("/cart");
    return view;
  },
);

export const applyCouponAction = action(applyCouponSchema, async (input) => {
  const identity = await resolveCartIdentity();
  const view = await applyCartCoupon(identity, input.code);
  revalidatePath("/cart");
  return view;
});

export const removeCouponAction = action(removeCouponSchema, async () => {
  const identity = await resolveCartIdentity();
  const view = await removeCartCoupon(identity);
  revalidatePath("/cart");
  return view;
});
