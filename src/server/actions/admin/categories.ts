"use server";

import { updateTag } from "next/cache";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import {
  createCategory,
  deleteCategory,
  reorderCategory,
  toggleCategoryActive,
  updateCategory,
} from "@/server/services/admin-catalog";
import {
  categoryIdSchema,
  createCategorySchema,
  reorderCategorySchema,
  toggleCategorySchema,
  updateCategorySchema,
} from "@/server/validators/admin-catalog";

function invalidateCategoryTags() {
  updateTag("products");
  updateTag("categories");
  updateTag("homepage");
}

export const createCategoryAction = action(
  createCategorySchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await createCategory(ctx, input);
    invalidateCategoryTags();
    return res;
  },
);

export const updateCategoryAction = action(
  updateCategorySchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await updateCategory(ctx, input);
    invalidateCategoryTags();
    return res;
  },
);

export const toggleCategoryActiveAction = action(
  toggleCategorySchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await toggleCategoryActive(ctx, input.id, input.isActive);
    invalidateCategoryTags();
    return res;
  },
);

export const reorderCategoryAction = action(
  reorderCategorySchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await reorderCategory(ctx, input.id, input.direction);
    invalidateCategoryTags();
    return res;
  },
);

export const deleteCategoryAction = action(
  categoryIdSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await deleteCategory(ctx, input.id);
    invalidateCategoryTags();
    return res;
  },
);
