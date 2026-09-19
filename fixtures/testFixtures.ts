import { test as base, expect } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { ProductsPage } from "../pages/ProductsPage";
import { CartPage } from "../pages/CartPage";

type MyFixtures = {
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
};

export const test = base.extend<MyFixtures>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  // Navigates to the inventory page before the test body runs.
  // The storageState (auth cookie) has already been injected by the
  // chromium project config before the browser even opens.
  productsPage: async ({ page }, use) => {
    await page.goto("/inventory.html");
    const productsPage = new ProductsPage(page);
    await use(productsPage);
  },

  // cartPage is a pure factory — it creates the POM instance but does NOT
  // navigate. This is intentional:
  //
  // - Tests that use ONLY cartPage navigate explicitly in the test body.
  //   This keeps the starting state visible and unambiguous.
  //
  // - Tests that use BOTH productsPage + cartPage must add products first
  //   (on inventory) then navigate via header.goToCart(). If cartPage also
  //   navigated, it would override productsPage's navigation and the test
  //   would arrive on an empty cart before adding anything.
  //
  // Rule of thumb: fixtures that own navigation are convenient for isolated
  // tests but become harmful when composed with other navigating fixtures.
  cartPage: async ({ page }, use) => {
    const cartPage = new CartPage(page);
    await use(cartPage);
  },
});

export { expect };
