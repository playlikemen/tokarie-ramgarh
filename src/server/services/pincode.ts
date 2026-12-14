import "server-only";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { KNOWN_RAMGARH_AREAS } from "@/lib/ramgarh-pincodes";
import { getDeliverySettings } from "./settings";

export interface PincodeCheckResult {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  etaMinDays: number | null;
  etaMaxDays: number | null;
  shippingFeePaise: number | null;
  localityName: string | null;
  areaName: string | null;
  district: string | null;
  state: string | null;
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
      areaName: deliveryZones.areaName,
      district: deliveryZones.district,
      state: deliveryZones.state,
      localityName: localities.name,
    })
    .from(deliveryZones)
    .leftJoin(localities, eq(deliveryZones.localityId, localities.id))
    .where(eq(deliveryZones.pincode, pincode))
    .limit(1);

  const settings = await getDeliverySettings();
  const known = KNOWN_RAMGARH_AREAS[pincode];

  if (!zone) {
    if (known) {
      return {
        pincode,
        serviceable: true,
        codAvailable: settings.codEnabled,
        etaMinDays: 2,
        etaMaxDays: 4,
        shippingFeePaise: settings.flatFeePaise,
        localityName: known.blockName,
        areaName: known.areaName,
        district: known.district,
        state: known.state,
        message: `Delivery available across ${known.areaName} (${known.blockName} block, ${known.district}).`,
      };
    }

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
        areaName: null,
        district: null,
        state: null,
        message:
          "Serviceable in development mode (configure verified PIN codes in Admin -> Localities before launch).",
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
      areaName: null,
      district: null,
      state: null,
      message:
        "This PIN code is outside currently configured Ramgarh delivery zones.",
    };
  }

  const area = zone.areaName ?? known?.areaName ?? zone.localityName ?? null;
  const dist = zone.district || known?.district || "Ramgarh";
  const st = zone.state || known?.state || "Jharkhand";

  if (!zone.isServiceable) {
    return {
      pincode,
      serviceable: false,
      codAvailable: false,
      etaMinDays: null,
      etaMaxDays: null,
      shippingFeePaise: null,
      localityName: zone.localityName ?? known?.blockName ?? null,
      areaName: area,
      district: dist,
      state: st,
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
    localityName: zone.localityName ?? known?.blockName ?? null,
    areaName: area,
    district: dist,
    state: st,
    message:
      zone.notes ??
      (area
        ? `Delivery available to ${area}, ${dist} (${pincode}).`
        : `Delivery available to ${pincode}.`),
  };
}
