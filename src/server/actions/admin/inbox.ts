"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  markAdminInquiryRead,
  markAllAdminInquiriesRead,
  toggleNewsletterSubscriberStatus,
} from "@/server/services/admin-inbox";
import {
  markAllInquiriesReadSchema,
  markInquiryReadSchema,
  toggleSubscriberStatusSchema,
} from "@/server/validators/admin-inbox";

export const markInquiryReadAction = action(
  markInquiryReadSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const res = await markAdminInquiryRead(ctx, input);
    revalidatePath("/admin/inbox");
    revalidatePath("/admin");
    return res;
  },
);

export const markAllInquiriesReadAction = action(
  markAllInquiriesReadSchema,
  async () => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const res = await markAllAdminInquiriesRead(ctx);
    revalidatePath("/admin/inbox");
    revalidatePath("/admin");
    return res;
  },
);

export const toggleSubscriberStatusAction = action(
  toggleSubscriberStatusSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const res = await toggleNewsletterSubscriberStatus(ctx, input);
    revalidatePath("/admin/inbox");
    revalidatePath("/admin");
    return res;
  },
);
