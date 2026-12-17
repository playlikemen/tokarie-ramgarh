import { describe, expect, it } from "vitest";
import {
  reorderBannerSchema,
  toggleBannerActiveSchema,
  upsertBannerSchema,
} from "@/server/validators/admin-content";
import { bannerSettingsValueSchema } from "@/server/validators/settings";

describe("Banner & slider settings validators", () => {
  it("parses default banner slider settings safely", () => {
    const parsed = bannerSettingsValueSchema.parse({});
    expect(parsed.autoPlay).toBe(true);
    expect(parsed.intervalSeconds).toBe(5);
    expect(parsed.showDots).toBe(true);
    expect(parsed.showArrows).toBe(true);
    expect(parsed.heroEnabled).toBe(true);
    expect(parsed.promoStripEnabled).toBe(true);
    expect(parsed.homepageMidEnabled).toBe(true);
    expect(parsed.categoryTopEnabled).toBe(true);
    expect(parsed.mobileHeroAspect).toBe("16/9");
  });

  it("enforces intervalSeconds bounds and rejects unknown keys", () => {
    expect(() =>
      bannerSettingsValueSchema.parse({ intervalSeconds: 1 }),
    ).toThrow();
    expect(() =>
      bannerSettingsValueSchema.parse({ intervalSeconds: 20 }),
    ).toThrow();
    expect(() =>
      bannerSettingsValueSchema.parse({ unknownFlag: true }),
    ).toThrow();
  });

  it("validates banner slide payloads with desktop + mobile artwork and schedule order", () => {
    const ok = upsertBannerSchema.parse({
      placement: "hero",
      title: "Festive Bazaar Flyers",
      subtitle: "Up to 25% off local goods",
      imageUrl: "/images/products/hero-bazaar.jpg",
      mobileImageUrl: "/images/products/forest-honey.jpg",
      ctaLabel: "Shop Now",
      ctaHref: "/shop",
      startsAt: "2026-12-01T10:00:00.000Z",
      endsAt: "2026-12-31T23:59:00.000Z",
      isActive: true,
      sortOrder: 0,
    });
    expect(ok.placement).toBe("hero");
    expect(ok.mobileImageUrl).toBe("/images/products/forest-honey.jpg");

    expect(() =>
      upsertBannerSchema.parse({
        placement: "promo_strip",
        title: "Invalid Schedule",
        imageUrl: "/images/products/hero-bazaar.jpg",
        startsAt: "2026-12-31T10:00:00.000Z",
        endsAt: "2026-12-01T10:00:00.000Z",
      }),
    ).toThrow();

    expect(() =>
      upsertBannerSchema.parse({
        placement: "hero",
        title: "Bad Link",
        imageUrl: "/images/products/hero-bazaar.jpg",
        ctaHref: "javascript:alert(1)",
      }),
    ).toThrow();
  });

  it("validates toggle and reorder payloads", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(toggleBannerActiveSchema.parse({ id, isActive: false }).isActive).toBe(
      false,
    );
    expect(reorderBannerSchema.parse({ id, direction: "up" }).direction).toBe(
      "up",
    );
    expect(() =>
      reorderBannerSchema.parse({ id, direction: "sideways" }),
    ).toThrow();
  });
});
