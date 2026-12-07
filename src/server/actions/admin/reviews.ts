"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import { moderateAdminReview } from "@/server/services/admin-reviews";
import { moderateReviewSchema } from "@/server/validators/admin-reviews";

export const moderateReviewAction = action(
  moderateReviewSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "reviews.moderate");

    const result = await moderateAdminReview(ctx, input);
    updateTag("reviews");
    updateTag("products");
    revalidatePath("/admin/reviews");
    return result;
  },
);
