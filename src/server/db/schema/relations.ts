import { relations } from "drizzle-orm";
import { account, session, user, userAddresses } from "./auth";
import {
  categories,
  productImages,
  productVariants,
  products,
  sellerSubmissions,
  sellers,
} from "./catalog";
import { coupons } from "./coupons";
import {
  cartItems,
  carts,
  reviews,
  wishlistItems,
  wishlists,
} from "./engagement";
import { deliveryZones, localities } from "./geo";
import { inventory, inventoryMovements } from "./inventory";
import { notificationDeliveries, notifications } from "./notifications";
import {
  couponRedemptions,
  orderItems,
  orderStatusHistory,
  orders,
} from "./orders";
import { payments, refunds } from "./payments";
import { permissions, rolePermissions, roles, staffMembers } from "./rbac";

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  addresses: many(userAddresses),
  staffMember: one(staffMembers, {
    fields: [user.id],
    references: [staffMembers.userId],
  }),
  orders: many(orders),
  reviews: many(reviews),
  notifications: many(notifications),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const userAddressesRelations = relations(userAddresses, ({ one }) => ({
  user: one(user, { fields: [userAddresses.userId], references: [user.id] }),
  locality: one(localities, {
    fields: [userAddresses.localityId],
    references: [localities.id],
  }),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  rolePermissions: many(rolePermissions),
  staffMembers: many(staffMembers),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(
  rolePermissions,
  ({ one }) => ({
    role: one(roles, {
      fields: [rolePermissions.roleId],
      references: [roles.id],
    }),
    permission: one(permissions, {
      fields: [rolePermissions.permissionId],
      references: [permissions.id],
    }),
  }),
);

export const staffMembersRelations = relations(staffMembers, ({ one }) => ({
  user: one(user, { fields: [staffMembers.userId], references: [user.id] }),
  role: one(roles, { fields: [staffMembers.roleId], references: [roles.id] }),
}));

export const localitiesRelations = relations(localities, ({ one, many }) => ({
  parent: one(localities, {
    fields: [localities.parentId],
    references: [localities.id],
    relationName: "localityParent",
  }),
  children: many(localities, { relationName: "localityParent" }),
  deliveryZones: many(deliveryZones),
  sellers: many(sellers),
}));

export const deliveryZonesRelations = relations(deliveryZones, ({ one }) => ({
  locality: one(localities, {
    fields: [deliveryZones.localityId],
    references: [localities.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "categoryParent",
  }),
  children: many(categories, { relationName: "categoryParent" }),
  products: many(products),
}));

export const sellersRelations = relations(sellers, ({ one, many }) => ({
  locality: one(localities, {
    fields: [sellers.localityId],
    references: [localities.id],
  }),
  user: one(user, { fields: [sellers.userId], references: [user.id] }),
  products: many(products),
}));

export const sellerSubmissionsRelations = relations(
  sellerSubmissions,
  ({ one }) => ({
    locality: one(localities, {
      fields: [sellerSubmissions.localityId],
      references: [localities.id],
    }),
    createdSeller: one(sellers, {
      fields: [sellerSubmissions.createdSellerId],
      references: [sellers.id],
    }),
  }),
);

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  seller: one(sellers, {
    fields: [products.sellerId],
    references: [sellers.id],
  }),
  originLocality: one(localities, {
    fields: [products.originLocalityId],
    references: [localities.id],
  }),
  variants: many(productVariants),
  images: many(productImages),
  reviews: many(reviews),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    inventory: one(inventory, {
      fields: [productVariants.id],
      references: [inventory.variantId],
    }),
    movements: many(inventoryMovements),
  }),
);

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  variant: one(productVariants, {
    fields: [inventory.variantId],
    references: [productVariants.id],
  }),
}));

export const inventoryMovementsRelations = relations(
  inventoryMovements,
  ({ one }) => ({
    variant: one(productVariants, {
      fields: [inventoryMovements.variantId],
      references: [productVariants.id],
    }),
    order: one(orders, {
      fields: [inventoryMovements.orderId],
      references: [orders.id],
    }),
  }),
);

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(user, { fields: [carts.userId], references: [user.id] }),
  items: many(cartItems),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, { fields: [cartItems.cartId], references: [carts.id] }),
  variant: one(productVariants, {
    fields: [cartItems.variantId],
    references: [productVariants.id],
  }),
}));

export const wishlistsRelations = relations(wishlists, ({ one, many }) => ({
  user: one(user, { fields: [wishlists.userId], references: [user.id] }),
  items: many(wishlistItems),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  wishlist: one(wishlists, {
    fields: [wishlistItems.wishlistId],
    references: [wishlists.id],
  }),
  product: one(products, {
    fields: [wishlistItems.productId],
    references: [products.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
  user: one(user, { fields: [reviews.userId], references: [user.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(user, { fields: [orders.userId], references: [user.id] }),
  coupon: one(coupons, { fields: [orders.couponId], references: [coupons.id] }),
  items: many(orderItems),
  statusHistory: many(orderStatusHistory),
  payments: many(payments),
  refunds: many(refunds),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
  seller: one(sellers, {
    fields: [orderItems.sellerId],
    references: [sellers.id],
  }),
}));

export const orderStatusHistoryRelations = relations(
  orderStatusHistory,
  ({ one }) => ({
    order: one(orders, {
      fields: [orderStatusHistory.orderId],
      references: [orders.id],
    }),
    actor: one(user, {
      fields: [orderStatusHistory.actorUserId],
      references: [user.id],
    }),
  }),
);

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
  refunds: many(refunds),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  order: one(orders, { fields: [refunds.orderId], references: [orders.id] }),
  payment: one(payments, {
    fields: [refunds.paymentId],
    references: [payments.id],
  }),
}));

export const couponsRelations = relations(coupons, ({ many }) => ({
  redemptions: many(couponRedemptions),
}));

export const couponRedemptionsRelations = relations(
  couponRedemptions,
  ({ one }) => ({
    coupon: one(coupons, {
      fields: [couponRedemptions.couponId],
      references: [coupons.id],
    }),
    order: one(orders, {
      fields: [couponRedemptions.orderId],
      references: [orders.id],
    }),
    user: one(user, {
      fields: [couponRedemptions.userId],
      references: [user.id],
    }),
  }),
);

export const notificationsRelations = relations(
  notifications,
  ({ one, many }) => ({
    user: one(user, { fields: [notifications.userId], references: [user.id] }),
    deliveries: many(notificationDeliveries),
  }),
);

export const notificationDeliveriesRelations = relations(
  notificationDeliveries,
  ({ one }) => ({
    notification: one(notifications, {
      fields: [notificationDeliveries.notificationId],
      references: [notifications.id],
    }),
  }),
);
