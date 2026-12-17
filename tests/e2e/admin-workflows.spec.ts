import { expect, test } from "@playwright/test";
import {
  archiveE2eProductBySlug,
  cleanupE2eDeliveryZone,
  ensureE2eAdminAccount,
  ensureE2eDeliveryZone,
  getInStockProductSlug,
} from "./helpers/e2e-db";

test.describe("Admin workflows: product creation visibility and order status timeline sync", () => {
  const adminEmail = "e2e-superadmin@tokrie.local";
  const adminPassword = "SuperAdmin#Password123";
  let existingSlug = "";
  let createdZone = false;
  const createdProductSlugs: string[] = [];

  test.beforeAll(async () => {
    existingSlug = await getInStockProductSlug();
    const zone = await ensureE2eDeliveryZone("829122");
    createdZone = zone.created;
    await ensureE2eAdminAccount({
      email: adminEmail,
      password: adminPassword,
      name: "E2E Super Admin",
    });
  });

  test.afterAll(async () => {
    for (const slug of createdProductSlugs) {
      await archiveE2eProductBySlug(slug);
    }
    if (createdZone) {
      await cleanupE2eDeliveryZone("829122");
    }
  });

  test("admin creates active product visible on storefront and updates customer order status", async ({
    browser,
  }, testInfo) => {
    test.setTimeout(90_000);
    const uniq = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const customerEmail = `e2e-adm-cust-${uniq}@tokrie.local`;
    const productName = `E2E Handcrafted Basket ${uniq}`;
    const productSlug = `e2e-basket-${uniq}`;
    const sku = `TR-E2E-${uniq}`;
    createdProductSlugs.push(productSlug);

    // 1. Customer places a COD order in isolated browser context
    const customerContext = await browser.newContext(testInfo.project.use);
    const custPage = await customerContext.newPage();

    await custPage.goto("/register");
    await custPage.getByLabel("Full name").fill("Anjali Devi");
    await custPage.getByLabel("Email address").fill(customerEmail);
    await custPage.getByLabel("Mobile number").fill("9876501234");
    await custPage.locator("#register-password").fill("Customer#1234");
    await custPage.locator("#register-confirm-password").fill("Customer#1234");
    await custPage.getByRole("button", { name: "Create account" }).click();
    await custPage.waitForURL(/\/account/, { waitUntil: "commit" });

    await custPage.goto(`/products/${existingSlug}`);
    await custPage.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(custPage.getByText(/added to cart/i)).toBeVisible();

    await custPage.goto("/checkout");
    await custPage.getByLabel("Label").fill("Home");
    await custPage.getByLabel("Full name").fill("Anjali Devi");
    await custPage.getByLabel("10-digit Phone").fill("9876501234");
    await custPage.getByLabel("House / Street / Locality").fill("Station Road");
    await custPage.getByLabel("City / Town").fill("Ramgarh");
    await custPage.getByLabel("District").fill("Ramgarh");
    await custPage.getByLabel("State").fill("Jharkhand");
    await custPage.getByLabel("6-digit PIN").fill("829122");
    await custPage.getByRole("button", { name: "Save & Use Address" }).click();

    const placeCodBtn = custPage.getByRole("button", { name: /Place COD Order/i });
    await expect(placeCodBtn).toBeEnabled({ timeout: 15_000 });
    await placeCodBtn.click();

    await custPage.waitForURL(/\/checkout\/success\?order=TR-/);
    const successUrl = new URL(custPage.url());
    const orderNumber = successUrl.searchParams.get("order")!;
    expect(orderNumber).toMatch(/^TR-/);

    await custPage.getByRole("link", { name: /View Order Details/i }).click();
    await custPage.waitForURL(/\/account\/orders\//);
    const customerOrderUrl = custPage.url();

    // 2. Admin signs in and creates a new active product
    const adminContext = await browser.newContext(testInfo.project.use);
    const adminPage = await adminContext.newPage();

    await adminPage.goto("/login?next=/admin/products/new");
    await adminPage.getByLabel("Email address").fill(adminEmail);
    await adminPage.locator("#login-password").fill(adminPassword);
    await adminPage.getByRole("button", { name: "Sign in" }).click();
    await adminPage.waitForURL(/\/admin\/products\/new/);

    await adminPage.locator("#product-name").fill(productName);
    await adminPage.locator("#product-slug").fill(productSlug);
    await adminPage
      .locator("#product-short-desc")
      .fill("Handwoven seasonal craft basket produced for E2E verification.");

    // Select category (first non-empty option)
    await adminPage.locator("#product-category").click();
    await adminPage.getByRole("option").first().click();

    // Select seller (first option)
    await adminPage.locator("#product-seller").click();
    await adminPage.getByRole("option").first().click();

    // Set status to active
    await adminPage.locator("#product-status").click();
    await adminPage.getByRole("option", { name: /Active/i }).click();

    // Fill variant 1 fields
    await adminPage.locator("#var-name-0").fill("Standard");
    await adminPage.locator("#var-sku-0").fill(sku);
    await adminPage.locator("#var-mrp-0").fill("450");
    await adminPage.locator("#var-price-0").fill("399");
    await adminPage.locator("#var-init-stock-0").fill("12");

    // Add placeholder product image via ImageUploader URL input
    const imageUrlInput = adminPage.getByPlaceholder(
      /Or paste placeholder\/image URL/i,
    );
    await imageUrlInput.fill("/images/placeholders/basket-weave.svg");
    await imageUrlInput
      .locator("..")
      .getByRole("button", { name: "Add", exact: true })
      .click();
    await adminPage
      .getByLabel("Alt text for image 1")
      .fill("Handcrafted basket preview");

    const createProductButton = adminPage.getByRole("button", {
      name: "Create Product",
    });
    await adminPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      });
    });
    await createProductButton.waitFor({ state: "visible" });
    await adminPage.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const hasHorizontalOverflow = await adminPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
    await createProductButton.click();
    await adminPage.waitForURL(/\/admin\/products\/[0-9a-f-]+$/, {
      waitUntil: "commit",
    });

    // 3. Verify created product appears on storefront /shop?q=...
    await adminPage.goto(`/shop?q=${encodeURIComponent(productName)}`);
    await expect(
      adminPage.getByRole("link", { name: productName, exact: true }),
    ).toBeVisible();

    // 4. Admin opens order and transitions status -> confirmed with customer note
    await adminPage.goto(`/admin/orders?q=${encodeURIComponent(orderNumber)}`);
    await adminPage.getByRole("link", { name: orderNumber }).click();
    await adminPage.waitForURL(/\/admin\/orders\/[0-9a-f-]+/);

    await adminPage.locator("#next-order-status").selectOption("confirmed");
    await adminPage
      .locator("#status-customer-note")
      .fill("Confirmed by Ramgarh dispatch team.");
    await adminPage.getByRole("button", { name: "Update Status" }).click();
    await expect(
      adminPage.getByText("Confirmed by Ramgarh dispatch team."),
    ).toBeVisible();

    // 5. Customer reloads order detail page and sees updated status & timeline note
    await custPage.goto(customerOrderUrl);
    await custPage.reload();
    await expect(
      custPage.getByText("Confirmed by Ramgarh dispatch team."),
    ).toBeVisible();

    await adminContext.close();
    await customerContext.close();
  });
});
