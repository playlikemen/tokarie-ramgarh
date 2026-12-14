import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { userAddresses } from "@/server/db/schema/auth";
import { localities } from "@/server/db/schema/geo";
import { AppError } from "@/server/errors";
import type { CheckoutAddressInput } from "@/server/validators/checkout";

export interface SavedAddressItem {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  district: string;
  state: string;
  pincode: string;
  localityId: string | null;
  isDefault: boolean;
}

export async function listUserAddresses(
  userId: string,
): Promise<SavedAddressItem[]> {
  return db
    .select({
      id: userAddresses.id,
      label: userAddresses.label,
      fullName: userAddresses.fullName,
      phone: userAddresses.phone,
      line1: userAddresses.line1,
      line2: userAddresses.line2,
      landmark: userAddresses.landmark,
      city: userAddresses.city,
      district: userAddresses.district,
      state: userAddresses.state,
      pincode: userAddresses.pincode,
      localityId: userAddresses.localityId,
      isDefault: userAddresses.isDefault,
    })
    .from(userAddresses)
    .where(eq(userAddresses.userId, userId))
    .orderBy(desc(userAddresses.isDefault), desc(userAddresses.createdAt));
}

export async function createUserAddress(
  userId: string,
  input: CheckoutAddressInput,
): Promise<SavedAddressItem> {
  let verifiedLocalityId: string | null = null;
  if (input.localityId && input.localityId.trim() !== "") {
    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.id, input.localityId))
      .limit(1);
    verifiedLocalityId = loc?.id ?? null;
  }

  return db.transaction(async (tx) => {
    if (input.isDefault) {
      await tx
        .update(userAddresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(userAddresses.userId, userId));
    }

    const [created] = await tx
      .insert(userAddresses)
      .values({
        userId,
        label: input.label,
        fullName: input.fullName,
        phone: input.phone,
        line1: input.line1,
        line2: input.line2 || null,
        landmark: input.landmark || null,
        city: input.city,
        district: input.district,
        state: input.state,
        pincode: input.pincode,
        localityId: verifiedLocalityId,
        isDefault: input.isDefault ?? false,
      })
      .returning({
        id: userAddresses.id,
        label: userAddresses.label,
        fullName: userAddresses.fullName,
        phone: userAddresses.phone,
        line1: userAddresses.line1,
        line2: userAddresses.line2,
        landmark: userAddresses.landmark,
        city: userAddresses.city,
        district: userAddresses.district,
        state: userAddresses.state,
        pincode: userAddresses.pincode,
        localityId: userAddresses.localityId,
        isDefault: userAddresses.isDefault,
      });

    if (!created) {
      throw new Error("Failed to save shipping address.");
    }

    return created;
  });
}

export async function updateUserAddress(
  userId: string,
  addressId: string,
  input: CheckoutAddressInput,
): Promise<SavedAddressItem> {
  let verifiedLocalityId: string | null = null;
  if (input.localityId && input.localityId.trim() !== "") {
    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.id, input.localityId))
      .limit(1);
    verifiedLocalityId = loc?.id ?? null;
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(
        and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)),
      )
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Address not found.");
    }

    if (input.isDefault) {
      await tx
        .update(userAddresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(userAddresses.userId, userId));
    }

    const [updated] = await tx
      .update(userAddresses)
      .set({
        label: input.label,
        fullName: input.fullName,
        phone: input.phone,
        line1: input.line1,
        line2: input.line2 || null,
        landmark: input.landmark || null,
        city: input.city,
        district: input.district,
        state: input.state,
        pincode: input.pincode,
        localityId: verifiedLocalityId,
        isDefault: input.isDefault ?? false,
        updatedAt: new Date(),
      })
      .where(
        and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)),
      )
      .returning({
        id: userAddresses.id,
        label: userAddresses.label,
        fullName: userAddresses.fullName,
        phone: userAddresses.phone,
        line1: userAddresses.line1,
        line2: userAddresses.line2,
        landmark: userAddresses.landmark,
        city: userAddresses.city,
        district: userAddresses.district,
        state: userAddresses.state,
        pincode: userAddresses.pincode,
        localityId: userAddresses.localityId,
        isDefault: userAddresses.isDefault,
      });

    if (!updated) {
      throw new Error("Failed to update shipping address.");
    }

    return updated;
  });
}

export async function deleteUserAddress(
  userId: string,
  addressId: string,
): Promise<void> {
  const deleted = await db
    .delete(userAddresses)
    .where(
      and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)),
    )
    .returning({ id: userAddresses.id });

  if (deleted.length === 0) {
    throw AppError.notFound("Address not found.");
  }
}

export async function setDefaultUserAddress(
  userId: string,
  addressId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [owned] = await tx
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(
        and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)),
      )
      .limit(1);

    if (!owned) {
      throw AppError.notFound("Address not found.");
    }

    await tx
      .update(userAddresses)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(eq(userAddresses.userId, userId));

    await tx
      .update(userAddresses)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(eq(userAddresses.id, addressId));
  });
}
