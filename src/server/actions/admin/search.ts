"use server";

import { z } from "zod";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { globalAdminSearch } from "@/server/services/admin-search";

const adminGlobalSearchSchema = z
  .object({
    q: z.string().trim().min(1).max(100),
  })
  .strict();

export const globalAdminSearchAction = action(
  adminGlobalSearchSchema,
  async (input) => {
    const ctx = await requireStaff();
    return globalAdminSearch(ctx, input.q);
  },
);
