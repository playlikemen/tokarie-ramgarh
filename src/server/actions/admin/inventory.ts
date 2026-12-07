"use server";

import { updateTag } from "next/cache";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import {
  adjustInventory,
  getVariantInventoryMovements,
} from "@/server/services/admin-inventory";
import {
  adjustInventorySchema,
  variantMovementsQuerySchema,
} from "@/server/validators/admin-inventory";

export const adjustInventoryAction = action(
  adjustInventorySchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await adjustInventory(ctx, input);
    updateTag("products");
    updateTag("categories");
    updateTag("homepage");
    if (res.productSlug) {
      updateTag(`product:${res.productSlug}`);
    }
    return res;
  },
);

export const getVariantMovementsAction = action(
  variantMovementsQuerySchema,
  async (input) => {
    const ctx = await requireStaff();
    return getVariantInventoryMovements(ctx, input.variantId, input.limit);
  },
);
