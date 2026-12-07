"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  bulkImportDeliveryZones,
  createLocality,
  deleteDeliveryZone,
  deleteLocality,
  saveDeliveryZone,
  updateLocality,
} from "@/server/services/admin-localities";
import {
  bulkImportZonesSchema,
  createLocalitySchema,
  deleteDeliveryZoneSchema,
  deleteLocalitySchema,
  deliveryZoneUpsertSchema,
  updateLocalitySchema,
} from "@/server/validators/admin-localities";

export const createLocalityAction = action(
  createLocalitySchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const created = await createLocality(ctx, input);
    updateTag("localities");
    updateTag(`locality:${created.slug}`);
    updateTag("products");
    updateTag("sellers");
    revalidatePath("/admin/localities");
    return created;
  },
);

export const updateLocalityAction = action(
  updateLocalitySchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const res = await updateLocality(ctx, input);
    updateTag("localities");
    updateTag(`locality:${res.locality.slug}`);
    if (res.previousSlug !== res.locality.slug) {
      updateTag(`locality:${res.previousSlug}`);
    }
    updateTag("products");
    updateTag("sellers");
    revalidatePath("/admin/localities");
    return res.locality;
  },
);

export const deleteLocalityAction = action(
  deleteLocalitySchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const deleted = await deleteLocality(ctx, input.id);
    updateTag("localities");
    updateTag(`locality:${deleted.slug}`);
    updateTag("products");
    updateTag("sellers");
    revalidatePath("/admin/localities");
    return deleted;
  },
);

export const saveDeliveryZoneAction = action(
  deliveryZoneUpsertSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const saved = await saveDeliveryZone(ctx, input);
    updateTag("localities");
    revalidatePath("/admin/localities");
    return saved;
  },
);

export const deleteDeliveryZoneAction = action(
  deleteDeliveryZoneSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const deleted = await deleteDeliveryZone(ctx, input.id);
    updateTag("localities");
    revalidatePath("/admin/localities");
    return deleted;
  },
);

export const bulkImportZonesAction = action(
  bulkImportZonesSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "localities.write");

    const summary = await bulkImportDeliveryZones(ctx, input.csv);
    updateTag("localities");
    revalidatePath("/admin/localities");
    return summary;
  },
);
