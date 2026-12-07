import { expect, test } from "@playwright/test";
import {
  cleanupE2eDeliveryZone,
  ensureE2eDeliveryZone,
  getInStockProductSlug,
} from "./helpers/e2e-db";

test.describe("Storefront register, browse, search, filter, cart, COD checkout & order tracking", () => {
  let productSlug = "";
  let createdZone = false;

  test.beforeAll(async () => {
    productSlug = await getInStockProductSlug();
    const zone = await ensureE2eDeliveryZone("829122");
    createdZone = zone.created;
  });

  test.afterAll(async () => {
    if (createdZone) {
      await cleanupE2eDeliveryZone("829122");
    }
  });

  test("registers a customer, searches, filters, adds to cart, checks PIN, places COD order, and views timeline & invoice", async ({
    page,
  }) => {
    const uniq = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const customerEmail = `e2e-cust-${uniq}@tokrie.local`;

    // 1. Register new customer account
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Rohan Mahto");
    await page.getByLabel("Email address").fill(customerEmail);
    await page.getByLabel("Mobile number").fill("9876543210");
    await page.locator("#register-password").fill("Customer#1234");
    await page.locator("#register-confirm-password").fill("Customer#1234");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(/\/account/);

    // 2. Browse home & verify no horizontal overflow on this viewport
    await page.goto("/");
    await expect(page.locator("main")).toBeVisible();
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(homeOverflow).toBe(false);

    // 3. Search & filter in catalog
    await page.goto("/search?q=mango");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/shop");
    await expect(page.locator("#catalog-sort")).toBeVisible();
    await page.locator("#catalog-sort").selectOption("price_asc");
    await page.waitForURL(/sort=price_asc/);

    // 4. Open PDP, check delivery PIN, verify styling & add to cart
    await page.goto(`/products/${productSlug}`);
    await expect(page.locator("h1")).toBeVisible();

    const pdpOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(pdpOverflow).toBe(false);

    await page.getByLabel("Enter 6-digit PIN code").fill("829122");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText(/Delivery available to 829122/i)).toBeVisible();

    await page.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    // 5. Cart page -> proceed to checkout
    await page.goto("/cart");
    await expect(page.getByRole("link", { name: /Proceed to Checkout/i })).toBeVisible();
    await page.getByRole("link", { name: /Proceed to Checkout/i }).click();
    await page.waitForURL(/\/checkout/);

    // 6. Save shipping address at checkout
    await page.getByLabel("Label").fill("Home");
    await page.getByLabel("Full name").fill("Rohan Mahto");
    await page.getByLabel("10-digit Phone").fill("9876543210");
    await page
      .getByLabel("House / Street / Locality")
      .fill("Main Bazaar Road, Near Chowk");
    await page.getByLabel("City / Town").fill("Ramgarh");
    await page.getByLabel("District").fill("Ramgarh");
    await page.getByLabel("State").fill("Jharkhand");
    await page.getByLabel("6-digit PIN").fill("829122");
    await page.getByRole("button", { name: "Save & Use Address" }).click();

    // Wait for address card to confirm selection & COD button enabled
    const placeCodBtn = page.getByRole("button", { name: /Place COD Order/i });
    await expect(placeCodBtn).toBeEnabled({ timeout: 15_000 });
    await placeCodBtn.click();

    // 7. Checkout success -> Order timeline -> Invoice
    await page.waitForURL(/\/checkout\/success\?order=TR-/);
    await expect(
      page.getByRole("heading", { name: /Order placed with Cash on Delivery/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: /View Order Details/i }).click();
    await page.waitForURL(/\/account\/orders\//);
    await expect(page.getByText(/Order Tracking/i)).toBeVisible();
    await expect(page.getByText(/Order placed/i).first()).toBeVisible();

    // Verify invoice link loads cleanly
    const invoiceHref = await page
      .locator('a[href$="/invoice"]')
      .first()
      .getAttribute("href");
    expect(invoiceHref).toBeTruthy();
    await page.goto(invoiceHref!);
    await expect(page.getByText(/Order Invoice|Tax Invoice|TR-/i).first()).toBeVisible();
  });

  test("optional Razorpay checkout modal smoke (runs only when E2E_RAZORPAY=1)", async ({
    page,
  }) => {
    test.skip(
      process.env.E2E_RAZORPAY !== "1",
      "Skipped unless E2E_RAZORPAY=1 and Razorpay test credentials are active.",
    );
    await page.goto("/checkout");
    await expect(page.getByText(/Razorpay/i)).toBeVisible();
  });
});
