"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  approveSellerSubmission,
  rejectSellerSubmission,
} from "@/server/services/admin-sellers";
import {
  approveSubmissionSchema,
  rejectSubmissionSchema,
} from "@/server/validators/admin-sellers";

export const approveSubmissionAction = action(
  approveSubmissionSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "sellers.write");

    const result = await approveSellerSubmission(ctx, input);
    updateTag("sellers");
    revalidatePath("/admin/submissions");
    revalidatePath("/admin/sellers");
    return result;
  },
);

export const rejectSubmissionAction = action(
  rejectSubmissionSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "sellers.write");

    const result = await rejectSellerSubmission(ctx, input);
    revalidatePath("/admin/submissions");
    return result;
  },
);
