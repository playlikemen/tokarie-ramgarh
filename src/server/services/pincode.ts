import "server-only";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { getDeliverySettings } from "./settings";

export interface PincodeCheckResult {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  etaMinDays: number | null;
  etaMaxDays: number | null;
  shippingFeePaise: number | null;
  localityName: string | null;
  message: string;
}

export async function checkPincodeServiceability(
  pincode: string,
): Promise<PincodeCheckResult> {
  const [zone] = await db
    .select({
      pincode: deliveryZones.pincode,
      isServiceable: deliveryZones.isServiceable,
      codAvailable: deliveryZones.codAvailable,
      etaMinDays: deliveryZones.etaMinDays,
      etaMaxDays: deliveryZones.etaMaxDays,
      shippingFeePaise: deliveryZones.shippingFeePaise,
      notes: deliveryZones.notes,
      localityName: localities.name,
    })
    .from(deliveryZones)
    .leftJoin(localities, eq(deliveryZones.localityId, localities.id))
    .where(eq(deliveryZones.pincode, pincode))
    .limit(1);

  const settings = await getDeliverySettings();

  if (!zone) {
    if (
      settings.allowAllPincodesInDev &&
      env.NODE_ENV !== "production" &&
      env.NODE_ENV !== "test"
    ) {
      return {
        pincode,
        serviceable: true,
        codAvailable: settings.codEnabled,
        etaMinDays: null,
        etaMaxDays: null,
        shippingFeePaise: settings.flatFeePaise,
        localityName: null,
        message:
          "Serviceable in development mode (configure verified PIN codes in Admin → Localities before launch).",
      };
    }

    return {
      pincode,
      serviceable: false,
      codAvailable: false,
      etaMinDays: null,
      etaMaxDays: null,
      shippingFeePaise: null,
      localityName: null,
      message:
        "No configured delivery zone found for this PIN code yet. Contact support or check back soon.",
    };
  }

  if (!zone.isServiceable) {
    return {
      pincode,
      serviceable: false,
      codAvailable: false,
      etaMinDays: null,
      etaMaxDays: null,
      shippingFeePaise: null,
      localityName: zone.localityName,
      message:
        zone.notes ?? "Delivery is currently not available for this PIN code.",
    };
  }

  const feePaise = zone.shippingFeePaise ?? settings.flatFeePaise;

  return {
    pincode,
    serviceable: true,
    codAvailable: settings.codEnabled && zone.codAvailable,
    etaMinDays: zone.etaMinDays,
    etaMaxDays: zone.etaMaxDays,
    shippingFeePaise: feePaise,
    localityName: zone.localityName,
    message:
      zone.notes ??
      (zone.localityName
        ? `Delivery available to ${zone.localityName} (${pincode}).`
        : `Delivery available to ${pincode}.`),
  };
}
