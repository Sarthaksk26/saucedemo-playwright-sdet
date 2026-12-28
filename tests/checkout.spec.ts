import { test, expect } from "../fixtures/testFixtures";
import { CartPage } from "../pages/CartPage";
import { CheckoutInfoPage } from "../pages/CheckoutInfoPage";
import { CheckoutOverviewPage } from "../pages/CheckoutOverviewPage";
import { CheckoutCompletePage } from "../pages/CheckoutCompletePage";
import { checkoutData } from "../test-data/checkout";

// ── ARCHITECTURE NOTE ────────────────────────────────────────────────────────
// All checkout tests start from the products page (productsPage fixture).
// The checkout flow requires at least one product in the cart before it can
// proceed — there is no meaningful test of checkout without a product.
//
// We build POM instances inline as we navigate through the flow, exactly as
// we did in the cart tests. This keeps each test's flow explicit and readable.
//
// A helper `addProductAndGoToCheckout()` is NOT introduced here because:
// 1. Not all tests need to reach the same step.
// 2. Helper functions that hide setup make debugging harder.
// 3. At this scale (5 tests), the repetition is acceptable and informative.
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Checkout", () => {
  // ─── POSITIVE: Complete end-to-end checkout ──────────────────────────────────
  //
  // This is the most important test in the suite. It validates the entire
  // purchase flow: add product → go to cart → checkout info → overview → finish.
  //
  // POSITIVE THINKING: We give the system valid data and verify it handles
  // the happy path correctly. If this test fails, the entire checkout feature
  // is broken for paying customers.
  //
  // We assert on the CONFIRMATION screen text — this is the single source of
  // truth that the order was submitted. Asserting earlier steps (info page
  // title, overview title) is done in their own dedicated tests below.
  test("standard user can complete a full checkout", async ({
    productsPage,
    page,
  }) => {
    // Step 1: Add a product to the cart
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    // Step 2: Proceed to checkout from cart
    const cartPage = new CartPage(page);
    await cartPage.proceedToCheckout();

    // Step 3: Fill in shipping info
    const infoPage = new CheckoutInfoPage(page);
    await infoPage.fill(
      checkoutData.valid.firstName,
      checkoutData.valid.lastName,
      checkoutData.valid.postalCode,
    );
    await infoPage.continue();

    // Step 4: Confirm overview loaded, then finish
    const overviewPage = new CheckoutOverviewPage(page);
    await overviewPage.finish();

    // Step 5: Assert confirmation
    const completePage = new CheckoutCompletePage(page);
    await expect(completePage.confirmationHeader).toHaveText(
      "Thank you for your order!",
    );
  });
 
  // ─── NEGATIVE: First name is required ───────────────────────────────────────
  //
  // NEGATIVE THINKING: We deliberately give the system invalid/incomplete
  // input and verify it protects the user from submitting a bad form.
  //
  // BOUNDARY THINKING: The "continue" button is the gate. The boundary is
  // "some required fields filled vs. at least one missing". Each missing field
  // is a distinct boundary — each gets its own test because they could be
  // implemented as separate validation rules with different error messages.
  //
  // We navigate directly to /checkout-step-one.html. SauceDemo allows this
  // even without a cart item — the form validation is independent of cart state.
  // This keeps the test focused on form validation, not on the add-to-cart flow.
  //
  // Locator: errorMessage uses data-test="error" — the same pattern as the
  // login page. SauceDemo is consistent here.
  //
  // Assertion: toContainText() not toHaveText() — the error message includes
  // an "×" close button text that is part of the element. toContainText()
  // matches the meaningful part without being fragile about surrounding content.
  test("checkout form requires first name", async ({ page }) => {
    await page.goto("/checkout-step-one.html");

    const infoPage = new CheckoutInfoPage(page);
    // Fill last name and postal code but deliberately omit first name
    await infoPage.fill("", checkoutData.valid.lastName, checkoutData.valid.postalCode);
    await infoPage.continue();

    await expect(infoPage.errorMessage).toContainText(
      "Error: First Name is required",
    );
  });

  test("checkout form requires last name", async ({ page }) => {
    await page.goto("/checkout-step-one.html");

    const infoPage = new CheckoutInfoPage(page);
    // Fill first name and postal code but deliberately omit last name
    await infoPage.fill(checkoutData.valid.firstName, "", checkoutData.valid.postalCode);
    await infoPage.continue();

    await expect(infoPage.errorMessage).toContainText(
      "Error: Last Name is required",
    );
  });

  test("checkout form requires postal code", async ({ page }) => {
    await page.goto("/checkout-step-one.html");

    const infoPage = new CheckoutInfoPage(page);
    // Fill first and last name but deliberately omit postal code
    await infoPage.fill(checkoutData.valid.firstName, checkoutData.valid.lastName, "");
    await infoPage.continue();

    await expect(infoPage.errorMessage).toContainText(
      "Error: Postal Code is required",
    );
  });

  // ─── POSITIVE: Overview page shows the right product and totals ──────────────
  //
  // Risk: The system accepts valid checkout info and moves to overview, but
  // shows the wrong product, wrong price, or miscalculates the total.
  // This is a data integrity risk distinct from "can the user complete checkout".
  //
  // We add ONE specific product so the prices are deterministic. We know:
  // - Backpack price: $29.99
  // - SauceDemo tax rate produces: Tax: $2.40
  // - Total: $32.39
  //
  // We use toContainText() because labels include the prefix
  // ("Item total: $29.99"), not just the number.
  //
  // BOUNDARY THINKING: We assert subtotal AND total — two points of the
  // calculation. If the subtotal is correct but the total is wrong, there
  // is a bug in the tax/addition logic. Both assertions are needed.
  test("checkout overview shows correct product price and total", async ({
    productsPage,
    page,
  }) => {
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    const cartPage = new CartPage(page);
    await cartPage.proceedToCheckout();

    const infoPage = new CheckoutInfoPage(page);
    await infoPage.fill(
      checkoutData.valid.firstName,
      checkoutData.valid.lastName,
      checkoutData.valid.postalCode,
    );
    await infoPage.continue();

    const overviewPage = new CheckoutOverviewPage(page);
    await expect(overviewPage.pageHeading).toHaveText("Checkout: Overview");
    await expect(overviewPage.subtotalLabel).toContainText("Item total: $29.99");
    await expect(overviewPage.totalLabel).toContainText("Total: $32.39");
  });

  // ─── NAVIGATION / RECOVERY: Can a user cancel checkout step one? ─────────────
  //
  // Risk: A user begins checkout but decides to edit items or cancel.
  // Clicking "Cancel" must safely return the user to /cart.html without losing
  // their selected cart items.
  //
  // Flow: Add product on inventory → open cart → proceed to checkout step one
  // → click cancel → assert navigation back to /cart.html → assert item remains.
  test("CHECKOUT-006 - user can cancel checkout step one and return to cart", async ({
    productsPage,
    page,
  }) => {
    // Step 1: Add product to cart and open cart
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    // Step 2: Proceed to checkout step one
    const cartPage = new CartPage(page);
    await cartPage.proceedToCheckout();

    // Step 3: Cancel from checkout step one
    const infoPage = new CheckoutInfoPage(page);
    await infoPage.cancel();

    // Step 4: Verify navigation returned to cart page
    await expect(page).toHaveURL(/cart\.html/);

    // Step 5: Verify the selected product is still present in the cart
    const item = cartPage.getItem("Sauce Labs Backpack");
    await expect(item.name).toHaveText("Sauce Labs Backpack");
    await expect(item.price).toHaveText("$29.99");
  });
});
