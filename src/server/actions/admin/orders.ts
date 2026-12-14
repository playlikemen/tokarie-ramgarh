"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  bulkMarkOrdersPacked,
  reconcileAdminPayment,
  refundAdminOrder,
  transitionAdminOrderStatus,
  updateAdminOrderNotes,
  updateAdminOrderShipping,
} from "@/server/services/admin-orders";
import {
  bulkMarkPackedSchema,
  reconcilePaymentSchema,
  refundOrderSchema,
  transitionAdminOrderStatusSchema,
  updateOrderNotesSchema,
  updateOrderShippingSchema,
} from "@/server/validators/admin-orders";

export const transitionAdminOrderStatusAction = action(
  transitionAdminOrderStatusSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.update_status");

    const res = await transitionAdminOrderStatus(ctx, input);
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath(`/admin/orders/${input.orderId}/invoice`);
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${input.orderId}`);
    return res;
  },
);

export const bulkMarkOrdersPackedAction = action(
  bulkMarkPackedSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.update_status");

    const res = await bulkMarkOrdersPacked(ctx, input);
    revalidatePath("/admin/orders");
    for (const id of input.orderIds) {
      revalidatePath(`/admin/orders/${id}`);
      revalidatePath(`/account/orders/${id}`);
    }
    revalidatePath("/account/orders");
    return res;
  },
);

export const updateAdminOrderShippingAction = action(
  updateOrderShippingSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.edit_shipping");

    const res = await updateAdminOrderShipping(ctx, input);
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath(`/account/orders/${input.orderId}`);
    return res;
  },
);

export const updateAdminOrderNotesAction = action(
  updateOrderNotesSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.update_status");

    const res = await updateAdminOrderNotes(ctx, input);
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath(`/account/orders/${input.orderId}`);
    return res;
  },
);

export const refundAdminOrderAction = action(
  refundOrderSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.refund");

    const res = await refundAdminOrder(ctx, input);
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath(`/admin/orders/${input.orderId}/invoice`);
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${input.orderId}`);
    return res;
  },
);

export const reconcileAdminPaymentAction = action(
  reconcilePaymentSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "orders.update_status");

    const res = await reconcileAdminPayment(ctx, input);
    revalidatePath(`/admin/orders/${input.orderId}`);
    return res;
  },
);
