import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { env } from "@/env";
import { db, type DbTransaction } from "@/server/db/client";
import { productVariants, products, sellers } from "@/server/db/schema/catalog";
import { cartItems, carts } from "@/server/db/schema/engagement";
import { inventory } from "@/server/db/schema/inventory";
import { AppError } from "@/server/errors";
import { evaluateCoupon } from "./coupons";
import { quote, type QuoteResult } from "./pricing";

export const GUEST_CART_COOKIE = "tr_cart";

export async function readGuestCartToken(): Promise<string | null> {
  try {
    const store = await cookies();
    const token = store.get(GUEST_CART_COOKIE)?.value;
    return token && token.length >= 16 ? token : null;
  } catch {
    return null;
  }
}

export async function setGuestCartCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(GUEST_CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearGuestCartCookie(): Promise<void> {
  try {
    const store = await cookies();
    store.delete(GUEST_CART_COOKIE);
  } catch {
    // Ignore outside request context
  }
}

export interface CartIdentity {
  userId?: string | null;
  guestToken?: string | null;
}

export interface CartView {
  cartId: string | null;
  itemCount: number;
  quote: QuoteResult;
}

async function findCartRow(identity: CartIdentity) {
  if (identity.userId) {
    const [row] = await db
      .select()
      .from(carts)
      .where(eq(carts.userId, identity.userId))
      .limit(1);
    return row ?? null;
  }

  if (identity.guestToken) {
    const [row] = await db
      .select()
      .from(carts)
      .where(eq(carts.guestToken, identity.guestToken))
      .limit(1);
    return row ?? null;
  }

  return null;
}

async function ensureCartRow(
  identity: CartIdentity,
): Promise<{ id: string; couponCode: string | null; newGuestToken?: string }> {
  if (identity.userId) {
    const existing = await findCartRow({ userId: identity.userId });
    if (existing) return existing;

    const [created] = await db
      .insert(carts)
      .values({ userId: identity.userId })
      .onConflictDoNothing({ target: carts.userId })
      .returning({ id: carts.id, couponCode: carts.couponCode });

    if (created) return created;

    const retry = await findCartRow({ userId: identity.userId });
    if (!retry) throw new Error("Failed to initialize user cart.");
    return retry;
  }

  const token = identity.guestToken ?? randomBytes(24).toString("hex");
  const existing = await findCartRow({ guestToken: token });
  if (existing) {
    return { ...existing, newGuestToken: identity.guestToken ? undefined : token };
  }

  const [created] = await db
    .insert(carts)
    .values({ guestToken: token })
    .onConflictDoNothing({ target: carts.guestToken })
    .returning({ id: carts.id, couponCode: carts.couponCode });

  if (created) {
    return { ...created, newGuestToken: identity.guestToken ? undefined : token };
  }

  const retry = await findCartRow({ guestToken: token });
  if (!retry) throw new Error("Failed to initialize guest cart.");
  return { ...retry, newGuestToken: identity.guestToken ? undefined : token };
}

export async function mergeGuestCartToUser(
  userId: string,
  guestToken: string,
): Promise<boolean> {
  if (!guestToken) return false;

  return await db.transaction(async (tx) => {
    const [guestCart] = await tx
      .select()
      .from(carts)
      .where(eq(carts.guestToken, guestToken))
      .for("update")
      .limit(1);

    if (!guestCart) {
      return false;
    }

    const guestItems = await tx
      .select()
      .from(cartItems)
      .where(eq(cartItems.cartId, guestCart.id));

    let [userCart] = await tx
      .select()
      .from(carts)
      .where(eq(carts.userId, userId))
      .limit(1);

    if (!userCart) {
      const [created] = await tx
        .insert(carts)
        .values({
          userId,
          couponCode: guestCart.couponCode,
        })
        .onConflictDoNothing({ target: carts.userId })
        .returning();

      if (created) {
        userCart = created;
      } else {
        const [retry] = await tx
          .select()
          .from(carts)
          .where(eq(carts.userId, userId))
          .limit(1);
        userCart = retry!;
      }
    } else if (!userCart.couponCode && guestCart.couponCode) {
      await tx
        .update(carts)
        .set({ couponCode: guestCart.couponCode, updatedAt: new Date() })
        .where(eq(carts.id, userCart.id));
    }

    if (guestItems.length > 0) {
      const existingUserItems = await tx
        .select()
        .from(cartItems)
        .where(eq(cartItems.cartId, userCart.id));
      const userByVariant = new Map(
        existingUserItems.map((item) => [item.variantId, item]),
      );

      const variantIds = guestItems.map((i) => i.variantId);
      const stockRows = await tx
        .select({
          variantId: productVariants.id,
          pricePaise: productVariants.pricePaise,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
        .where(inArray(productVariants.id, variantIds));
      const stockMap = new Map(stockRows.map((r) => [r.variantId, r]));

      for (const gItem of guestItems) {
        const stockInfo = stockMap.get(gItem.variantId);
        if (!stockInfo) continue;
        const available = Math.max(
          0,
          (stockInfo.onHand ?? 0) - (stockInfo.reserved ?? 0),
        );
        if (available <= 0) continue;

        const existing = userByVariant.get(gItem.variantId);
        const maxQty = Math.min(20, Math.trunc(available));
        const addQty = Math.max(1, Math.trunc(gItem.quantity));
        const targetQty = Math.min(
          maxQty,
          (existing?.quantity ?? 0) + addQty,
        );
        if (targetQty <= 0) continue;

        await tx
          .insert(cartItems)
          .values({
            cartId: userCart.id,
            variantId: gItem.variantId,
            quantity: targetQty,
            addedPricePaise: stockInfo.pricePaise,
          })
          .onConflictDoUpdate({
            target: [cartItems.cartId, cartItems.variantId],
            set: {
              quantity: sql`LEAST(${sql.raw(String(maxQty))}, ${cartItems.quantity} + ${sql.raw(String(addQty))})`,
              addedPricePaise: stockInfo.pricePaise,
              updatedAt: new Date(),
            },
          });
      }
    }

    await tx.delete(carts).where(eq(carts.id, guestCart.id));
    return true;
  });
}

export async function getCartCount(identity: CartIdentity): Promise<number> {
  const cart = await findCartRow(identity);
  if (!cart) return 0;

  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${cartItems.quantity}), 0)::int`,
    })
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id));

  return row?.total ?? 0;
}

export async function getCartView(
  identity: CartIdentity & { pincode?: string | null },
): Promise<CartView> {
  const cart = await findCartRow(identity);
  if (!cart) {
    const emptyQuote = await quote({
      lines: [],
      pincode: identity.pincode,
      userId: identity.userId,
    });
    return { cartId: null, itemCount: 0, quote: emptyQuote };
  }

  const rows = await db
    .select({
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      addedPricePaise: cartItems.addedPricePaise,
    })
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(asc(cartItems.createdAt));

  const q = await quote({
    lines: rows.map((r) => ({
      variantId: r.variantId,
      quantity: r.quantity,
      expectedPricePaise: r.addedPricePaise,
    })),
    couponCode: cart.couponCode,
    pincode: identity.pincode,
    userId: identity.userId,
  });

  const itemCount = q.lines.reduce((sum, l) => sum + l.quantity, 0);
  return { cartId: cart.id, itemCount, quote: q };
}

export async function addToCartItem(
  identity: CartIdentity,
  input: { variantId: string; quantity: number },
): Promise<CartView & { newGuestToken?: string }> {
  const [variant] = await db
    .select({
      id: productVariants.id,
      pricePaise: productVariants.pricePaise,
      isActive: productVariants.isActive,
      productStatus: products.status,
      productArchivedAt: products.archivedAt,
      sellerStatus: sellers.status,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
    .where(eq(productVariants.id, input.variantId))
    .limit(1);

  if (
    !variant ||
    !variant.isActive ||
    variant.productStatus !== "active" ||
    variant.productArchivedAt !== null ||
    variant.sellerStatus !== "active"
  ) {
    throw AppError.notFound("This product variant is currently unavailable.");
  }

  const available = Math.max(
    0,
    (variant.onHand ?? 0) - (variant.reserved ?? 0),
  );
  if (available <= 0) {
    throw AppError.insufficientStock("This item is currently out of stock.");
  }

  const cart = await ensureCartRow(identity);

  const [existing] = await db
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.cartId, cart.id),
        eq(cartItems.variantId, input.variantId),
      ),
    )
    .limit(1);

  const nextQty = Math.min(20, (existing?.quantity ?? 0) + input.quantity);
  if (nextQty > available) {
    throw AppError.insufficientStock(
      `Only ${available} unit${available === 1 ? "" : "s"} available right now.`,
    );
  }

  if (existing) {
    await db
      .update(cartItems)
      .set({
        quantity: nextQty,
        addedPricePaise: variant.pricePaise,
        updatedAt: new Date(),
      })
      .where(eq(cartItems.id, existing.id));
  } else {
    const maxQty = Math.min(20, Math.trunc(available));
    const addQty = Math.max(1, Math.trunc(input.quantity));
    const cappedInitial = Math.min(maxQty, addQty);
    await db
      .insert(cartItems)
      .values({
        cartId: cart.id,
        variantId: input.variantId,
        quantity: cappedInitial,
        addedPricePaise: variant.pricePaise,
      })
      .onConflictDoUpdate({
        target: [cartItems.cartId, cartItems.variantId],
        set: {
          quantity: sql`LEAST(${sql.raw(String(maxQty))}, ${cartItems.quantity} + ${sql.raw(String(addQty))})`,
          addedPricePaise: variant.pricePaise,
          updatedAt: new Date(),
        },
      });
  }

  const view = await getCartView({
    userId: identity.userId,
    guestToken: cart.newGuestToken ?? identity.guestToken,
  });

  return { ...view, newGuestToken: cart.newGuestToken };
}

export async function updateCartItemQty(
  identity: CartIdentity,
  input: { variantId: string; quantity: number },
): Promise<CartView> {
  const cart = await findCartRow(identity);
  if (!cart) {
    return getCartView(identity);
  }

  if (input.quantity === 0) {
    await db
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.cartId, cart.id),
          eq(cartItems.variantId, input.variantId),
        ),
      );
    return getCartView(identity);
  }

  const [variant] = await db
    .select({
      pricePaise: productVariants.pricePaise,
      isActive: productVariants.isActive,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
    })
    .from(productVariants)
    .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
    .where(eq(productVariants.id, input.variantId))
    .limit(1);

  if (!variant || !variant.isActive) {
    throw AppError.notFound("Product variant not found.");
  }

  const available = Math.max(
    0,
    (variant.onHand ?? 0) - (variant.reserved ?? 0),
  );
  if (input.quantity > available) {
    throw AppError.insufficientStock(
      available === 0
        ? "This item is now out of stock."
        : `Only ${available} unit${available === 1 ? "" : "s"} available.`,
    );
  }

  await db
    .update(cartItems)
    .set({
      quantity: Math.min(20, input.quantity),
      addedPricePaise: variant.pricePaise,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(cartItems.cartId, cart.id),
        eq(cartItems.variantId, input.variantId),
      ),
    );

  return getCartView(identity);
}

export async function removeCartItemByVariant(
  identity: CartIdentity,
  variantId: string,
): Promise<CartView> {
  const cart = await findCartRow(identity);
  if (!cart) {
    return getCartView(identity);
  }

  await db
    .delete(cartItems)
    .where(
      and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId)),
    );

  return getCartView(identity);
}

export async function applyCartCoupon(
  identity: CartIdentity,
  code: string,
): Promise<CartView> {
  const cart = await findCartRow(identity);
  if (!cart) {
    throw AppError.validation("Add items to your cart before applying a coupon.");
  }

  const currentView = await getCartView(identity);
  if (currentView.quote.lines.length === 0) {
    throw AppError.validation("Add items to your cart before applying a coupon.");
  }

  const evalRes = await evaluateCoupon({
    code,
    userId: identity.userId,
    lines: currentView.quote.lines,
  });

  if (!evalRes.valid) {
    throw AppError.validation(evalRes.message);
  }

  await db
    .update(carts)
    .set({ couponCode: evalRes.code, updatedAt: new Date() })
    .where(eq(carts.id, cart.id));

  return getCartView(identity);
}

export async function removeCartCoupon(identity: CartIdentity): Promise<CartView> {
  const cart = await findCartRow(identity);
  if (!cart) return getCartView(identity);

  await db
    .update(carts)
    .set({ couponCode: null, updatedAt: new Date() })
    .where(eq(carts.id, cart.id));

  return getCartView(identity);
}

export async function clearCartLinesInTx(
  tx: DbTransaction,
  userId: string,
  variantIds: string[],
): Promise<void> {
  const [userCart] = await tx
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  if (!userCart || variantIds.length === 0) return;

  await tx
    .delete(cartItems)
    .where(
      and(
        eq(cartItems.cartId, userCart.id),
        inArray(cartItems.variantId, variantIds),
      ),
    );

  const remaining = await tx
    .select({ id: cartItems.id })
    .from(cartItems)
    .where(eq(cartItems.cartId, userCart.id))
    .limit(1);

  if (remaining.length === 0) {
    await tx
      .update(carts)
      .set({ couponCode: null, updatedAt: new Date() })
      .where(eq(carts.id, userCart.id));
  }
}
