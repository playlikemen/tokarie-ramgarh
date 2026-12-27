import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  cleanupE2eDeliveryZone,
  ensureE2eAdminAccount,
  ensureE2eDeliveryZone,
  getInStockProductSlug,
} from "./helpers/e2e-db";

async function expectNoSeriousA11yViolations(page: Page, routeName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );

  expect(
    seriousOrCritical,
    `Axe accessibility violations on ${routeName}:\n${JSON.stringify(
      seriousOrCritical.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          failureSummary: n.failureSummary,
        })),
      })),
      null,
      2,
    )}`,
  ).toEqual([]);
}

test.describe("Accessibility & SEO checks", () => {
  let productSlug = "";
  let createdZone = false;
  const adminEmail = "e2e-axe-admin@tokrie.local";
  const adminPassword = "AxeAdmin#Password123";

  test.beforeAll(async () => {
    productSlug = await getInStockProductSlug();
    const zone = await ensureE2eDeliveryZone("829122");
    createdZone = zone.created;
    await ensureE2eAdminAccount({
      email: adminEmail,
      password: adminPassword,
      name: "E2E Axe Admin",
    });
  });

  test.afterAll(async () => {
    if (createdZone) {
      await cleanupE2eDeliveryZone("829122");
    }
  });

  test("public storefront routes have clean SEO metadata and pass WCAG AA axe checks", async ({
    page,
  }) => {
    // 1. Home
    await page.goto("/");
    await expect(page).toHaveTitle(/Ramgarh की Tokrie/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /.+/,
    );
    const homeLd = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(homeLd.some((t) => t.includes('"@type":"Organization"'))).toBe(true);
    await expectNoSeriousA11yViolations(page, "Home (/)");

    // 2. Listing (/shop)
    await page.goto("/shop");
    await expect(page).toHaveTitle(/Shop.*Ramgarh की Tokrie/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/shop/,
    );
    await expectNoSeriousA11yViolations(page, "Listing (/shop)");

    // 3. PDP (/products/[slug])
    await page.goto(`/products/${productSlug}`);
    await expect(page).toHaveTitle(/Ramgarh की Tokrie/i);
    const pdpLd = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(pdpLd.some((t) => t.includes('"@type":"Product"'))).toBe(true);
    expect(pdpLd.some((t) => t.includes('"@type":"BreadcrumbList"'))).toBe(
      true,
    );
    await expectNoSeriousA11yViolations(page, `PDP (/products/${productSlug})`);

    // Add item to cart for /cart check
    await page.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    // 4. Cart (/cart)
    await page.goto("/cart");
    await expect(page).toHaveTitle(/Cart|Basket|Ramgarh की Tokrie/i);
    await expectNoSeriousA11yViolations(page, "Cart (/cart)");

    // 5. Login (/login)
    await page.goto("/login");
    await expect(page).toHaveTitle(/Sign in.*Ramgarh की Tokrie/i);
    await expectNoSeriousA11yViolations(page, "Login (/login)");
  });

  test("authenticated customer & admin routes pass WCAG AA axe checks and expose valid sitemap/robots", async ({
    browser,
    request,
  }, testInfo) => {
    // Check /sitemap.xml and /robots.txt
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("/shop");
    expect(sitemapText).not.toContain("/admin");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Disallow: /admin/");

    // Customer context: register fresh user, add product to cart, verify /checkout and /account/orders
    const customerContext = await browser.newContext(testInfo.project.use);
    const custPage = await customerContext.newPage();
    const uniqueEmail = `e2e-axe-${Date.now()}-${Math.floor(Math.random() * 10000)}@tokrie.local`;

    await custPage.goto("/register");
    await custPage.getByLabel("Full name").fill("Axe Customer");
    await custPage.getByLabel("Email address").fill(uniqueEmail);
    await custPage.getByLabel("Mobile number").fill("9876543210");
    await custPage.locator("#register-password").fill("Customer#1234");
    await custPage.locator("#register-confirm-password").fill("Customer#1234");
    await custPage.getByRole("button", { name: "Create account" }).click();
    await custPage.waitForURL(/\/account/, { waitUntil: "commit" });

    await custPage.goto(`/products/${productSlug}`);
    await custPage.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(custPage.getByText(/added to cart/i)).toBeVisible();

    // 6. Checkout (/checkout)
    await custPage.goto("/checkout");
    await expect(custPage.getByText(/1\. Delivery Address/i)).toBeVisible();
    await expectNoSeriousA11yViolations(custPage, "Checkout (/checkout)");

    // 7. Account Orders (/account/orders)
    await custPage.goto("/account/orders");
    await expect(
      custPage.getByRole("heading", { name: "Your Orders", level: 1 }),
    ).toBeVisible();
    await expectNoSeriousA11yViolations(
      custPage,
      "Account Orders (/account/orders)",
    );
    await customerContext.close();

    // Admin context: sign in as super_admin and check /admin/products
    const adminContext = await browser.newContext(testInfo.project.use);
    const adminPage = await adminContext.newPage();
    await adminPage.goto("/login?next=/admin/products");
    await adminPage.getByLabel("Email address").fill(adminEmail);
    await adminPage.locator("#login-password").fill(adminPassword);
    await adminPage.getByRole("button", { name: "Sign in" }).click();
    await adminPage.waitForURL(/\/admin\/products/);

    await expect(
      adminPage.getByRole("heading", { name: /Products/i, level: 1 }),
    ).toBeVisible();
    await expectNoSeriousA11yViolations(
      adminPage,
      "Admin Products (/admin/products)",
    );
    await adminContext.close();
  });
});
