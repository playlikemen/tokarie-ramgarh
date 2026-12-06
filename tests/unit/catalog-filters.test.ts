import { describe, expect, it } from "vitest";
import {
  buildCatalogHref,
  parseCatalogFilters,
} from "@/lib/catalog-filters";

describe("catalog filters", () => {
  it("parses valid URL params and ignores invalid values", () => {
    const parsed = parseCatalogFilters({
      q: "  mango pickle ",
      category: "food-and-groceries",
      min: "100",
      max: "-5",
      inStock: "1",
      rating: "4",
      discount: "10",
      page: "2",
    });

    expect(parsed).toEqual({
      q: "mango pickle",
      category: "food-and-groceries",
      sub: undefined,
      min: 100,
      max: undefined,
      inStock: true,
      seller: undefined,
      rating: 4,
      discount: 10,
      locality: undefined,
      sort: "relevance",
      page: 2,
    });
  });

  it("defaults sort to newest without query and builds clean URLs", () => {
    const parsed = parseCatalogFilters({ category: "handicrafts" });
    expect(parsed.sort).toBe("newest");
    expect(parsed.page).toBe(1);

    const url = buildCatalogHref("/shop", {
      category: "handicrafts",
      inStock: true,
      sort: "price_asc",
      page: 1,
    });
    expect(url).toBe("/shop?category=handicrafts&inStock=1&sort=price_asc");
  });
});
