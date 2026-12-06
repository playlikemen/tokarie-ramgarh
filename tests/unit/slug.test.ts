import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("produces lowercase kebab slugs", () => {
    expect(slugify("Ramgarh Forest Honey (500g)")).toBe(
      "ramgarh-forest-honey-500g",
    );
    expect(slugify("  Café & Spices — Special!  ")).toBe(
      "cafe-spices-special",
    );
    expect(slugify("---already-slugged---")).toBe("already-slugged");
  });
});
