import { describe, expect, it } from "vitest";
import { parseLocale, TR_DICT } from "@/lib/i18n";
import {
  KNOWN_RAMGARH_AREAS,
  RAMGARH_BLOCKS,
  SAMPLE_SERVICEABLE_PINCODES,
} from "@/lib/ramgarh-pincodes";
import {
  reconcilePaymentSchema,
  SETTLEMENT_STATUS_VALUES,
} from "@/server/validators/admin-orders";
import { updateCheckoutAddressSchema } from "@/server/validators/checkout";
import { sellerSubmissionSchema } from "@/server/validators/seller-submission";

describe("Tokrie QA & Ramgarh district enhancements", () => {
  it("covers all 6 verified administrative blocks of Ramgarh district", () => {
    expect(RAMGARH_BLOCKS).toEqual([
      "Ramgarh",
      "Patratu",
      "Mandu",
      "Gola",
      "Chitarpur",
      "Dulmi",
    ]);
    const blocksCovered = new Set(
      Object.values(KNOWN_RAMGARH_AREAS).map((entry) => entry.blockName),
    );
    for (const block of RAMGARH_BLOCKS) {
      expect(blocksCovered.has(block)).toBe(true);
    }
    expect(KNOWN_RAMGARH_AREAS["829122"].areaName).toBe("Ramgarh Cantonment");
    expect(KNOWN_RAMGARH_AREAS["822012"]?.areaName).toBe("Mesra / Ramgarh Corridor");
    expect(KNOWN_RAMGARH_AREAS["825330"]?.areaName).toBe("Ramgarh / Kuju Corridor");
    expect(SAMPLE_SERVICEABLE_PINCODES.map((s) => s.pincode)).toContain("822012");
  });

  it("validates saved address editing with strict UUID and PIN format", () => {
    const valid = updateCheckoutAddressSchema.safeParse({
      addressId: "11111111-1111-4111-8111-111111111111",
      label: "Home",
      fullName: "Asha Devi",
      phone: "9876543210",
      line1: "Ward 4, Near Subhash Chowk",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "829122",
      isDefault: true,
    });
    expect(valid.success).toBe(true);

    const invalidPin = updateCheckoutAddressSchema.safeParse({
      addressId: "11111111-1111-4111-8111-111111111111",
      label: "Home",
      fullName: "Asha Devi",
      phone: "9876543210",
      line1: "Ward 4, Near Subhash Chowk",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "001234",
    });
    expect(invalidPin.success).toBe(false);
  });

  it("validates UTR and settlement reconciliation payloads", () => {
    expect(SETTLEMENT_STATUS_VALUES).toContain("reconciled");
    const valid = reconcilePaymentSchema.safeParse({
      orderId: "11111111-1111-4111-8111-111111111111",
      paymentId: "22222222-2222-4222-8222-222222222222",
      utrReference: "432198765432",
      gatewayMethod: "upi",
      settlementStatus: "reconciled",
      settlementReference: "settle_NZ001",
      gatewayFeePaise: 980,
      reconciliationNotes: "Verified in Razorpay T+2 payout",
    });
    expect(valid.success).toBe(true);

    const badFee = reconcilePaymentSchema.safeParse({
      orderId: "11111111-1111-4111-8111-111111111111",
      paymentId: "22222222-2222-4222-8222-222222222222",
      settlementStatus: "settled",
      gatewayFeePaise: -50,
    });
    expect(badFee.success).toBe(false);
  });

  it("validates structured SHG/FPO/artisan onboarding fields", () => {
    const parsed = sellerSubmissionSchema.safeParse({
      businessName: "Patratu Women Honey SHG",
      contactPerson: "Sunita Kumari",
      phone: "9876543210",
      sellerCategory: "SHG",
      registrationNumber: "JSLPS-RAM-2025-18",
      certificationType: "FSSAI",
      certificationNumber: "11125000001234",
      localityText: "Patratu",
      pincode: "829119",
      productSummary: "Wild forest multiflora honey in 250g and 500g glass jars.",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.sellerCategory).toBe("SHG");
      expect(parsed.data.certificationType).toBe("FSSAI");
    }
  });

  it("provides bilingual EN and Hindi dictionary coverage", () => {
    expect(parseLocale("hi")).toBe("hi");
    expect(parseLocale("fr")).toBe("en");
    expect(TR_DICT.hi.nav.shop).toBeTruthy();
    expect(TR_DICT.hi.pincode.heading).toBeTruthy();
    expect(TR_DICT.hi.footer.blocksTab).toContain("6");
  });
});
