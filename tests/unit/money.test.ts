import { describe, expect, it } from "vitest";
import {
  discountPercent,
  formatINR,
  paiseToRupees,
  rupeesToPaise,
} from "@/lib/money";

describe("money utilities", () => {
  it("formats integer paise in INR", () => {
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(14900)).toBe("₹149");
    expect(formatINR(14950)).toBe("₹149.50");
    expect(formatINR(14900, { showZeroDecimals: true })).toBe("₹149.00");
    expect(formatINR(12500000)).toBe("₹1,25,000");
    expect(formatINR(-10000)).toBe("-₹100");
  });

  it("converts rupees to integer paise and back", () => {
    expect(rupeesToPaise(249.5)).toBe(24950);
    expect(rupeesToPaise(199)).toBe(19900);
    expect(paiseToRupees(24950)).toBe(249.5);
    expect(() => rupeesToPaise(Number.NaN)).toThrow();
  });

  it("computes integer discount percentage rounded down", () => {
    expect(discountPercent(10000, 7500)).toBe(25);
    expect(discountPercent(10000, 6667)).toBe(33);
    expect(discountPercent(10000, 10000)).toBe(0);
    expect(discountPercent(0, 500)).toBe(0);
  });
});
