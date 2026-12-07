"use server";

import { updateTag } from "next/cache";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import {
  archiveProduct,
  bulkUpdateProducts,
  createProduct,
  deleteProduct,
  restoreProduct,
  updateProduct,
} from "@/server/services/admin-catalog";
import {
  bulkProductsSchema,
  createProductSchema,
  productIdSchema,
  restoreProductSchema,
  updateProductSchema,
} from "@/server/validators/admin-catalog";

function invalidateCatalogTags(slugs: string[]) {
  updateTag("products");
  updateTag("categories");
  updateTag("homepage");
  updateTag("sellers");
  updateTag("localities");
  for (const slug of slugs) {
    if (slug) {
      updateTag(`product:${slug}`);
    }
  }
}

export const createProductAction = action(
  createProductSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await createProduct(ctx, input);
    invalidateCatalogTags([res.slug]);
    return res;
  },
);

export const updateProductAction = action(
  updateProductSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await updateProduct(ctx, input);
    const slugs =
      res.previousSlug !== res.slug
        ? [res.slug, res.previousSlug]
        : [res.slug];
    invalidateCatalogTags(slugs);
    return res;
  },
);

export const archiveProductAction = action(
  productIdSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await archiveProduct(ctx, input.id);
    invalidateCatalogTags([res.slug]);
    return res;
  },
);

export const restoreProductAction = action(
  restoreProductSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await restoreProduct(ctx, input.id, input.status);
    invalidateCatalogTags([res.slug]);
    return res;
  },
);

export const deleteProductAction = action(
  productIdSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await deleteProduct(ctx, input.id);
    invalidateCatalogTags([res.slug]);
    return res;
  },
);

export const bulkUpdateProductsAction = action(
  bulkProductsSchema,
  async (input) => {
    const ctx = await requireStaff();
    const res = await bulkUpdateProducts(ctx, input);
    invalidateCatalogTags(res.slugs);
    return res;
  },
);
