"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  deleteCollection,
  deleteTestimonial,
  updateAnnouncementSettings,
  updateContentPage,
  updateHomepageSettings,
  upsertCollection,
  upsertTestimonial,
} from "@/server/services/admin-content";
import {
  deleteCollectionSchema,
  deleteTestimonialSchema,
  updateContentPageSchema,
  upsertCollectionSchema,
  upsertTestimonialSchema,
} from "@/server/validators/admin-content";
import {
  announcementSettingsValueSchema,
  homepageSettingsValueSchema,
} from "@/server/validators/settings";

export const updateHomepageSettingsAction = action(
  homepageSettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await updateHomepageSettings(ctx, input);
    updateTag("homepage");
    updateTag("settings");
    updateTag("settings:homepage");
    revalidatePath("/admin/content");
    return saved;
  },
);

export const updateAnnouncementSettingsAction = action(
  announcementSettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await updateAnnouncementSettings(ctx, input);
    updateTag("settings");
    updateTag("settings:announcement");
    revalidatePath("/admin/content");
    return saved;
  },
);

export const updateContentPageAction = action(
  updateContentPageSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await updateContentPage(ctx, input);
    updateTag("content");
    updateTag(`content:${saved.slug}`);
    revalidatePath("/admin/content");
    return saved;
  },
);

export const upsertCollectionAction = action(
  upsertCollectionSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await upsertCollection(ctx, input);
    updateTag("collections");
    updateTag("homepage");
    revalidatePath("/admin/content");
    return saved;
  },
);

export const deleteCollectionAction = action(
  deleteCollectionSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const deleted = await deleteCollection(ctx, input.id);
    updateTag("collections");
    updateTag("homepage");
    revalidatePath("/admin/content");
    return deleted;
  },
);

export const upsertTestimonialAction = action(
  upsertTestimonialSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await upsertTestimonial(ctx, input);
    updateTag("testimonials");
    updateTag("homepage");
    revalidatePath("/admin/content");
    return saved;
  },
);

export const deleteTestimonialAction = action(
  deleteTestimonialSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const deleted = await deleteTestimonial(ctx, input.id);
    updateTag("testimonials");
    updateTag("homepage");
    revalidatePath("/admin/content");
    return deleted;
  },
);
