import { test, expect } from "../fixtures/testFixtures";
import { CartPage } from "../pages/CartPage";

// ARCHITECTURE NOTE — why we construct CartPage inline here:
//
// Tests that flow through inventory → cart need to:
//   1. Start on inventory (productsPage fixture handles this)
//   2. Add products
//   3. Navigate to the cart
//   4. Assert on the cart
//
// We don't use the `cartPage` fixture for these "flow" tests because
// fixtures cannot know which page they'll be called from. If we requested
// both `productsPage` AND `cartPage`, both share the same `page` instance,
// but their setup order is not guaranteed in a way that supports this flow.
//
// Instead: the `productsPage` fixture navigates to inventory. The test adds
// products and navigates to cart via the header. Then we construct CartPage
// directly in the test body — it's a lightweight class that just wraps the
// already-loaded `page`. This is perfectly valid POM usage.
//
// Tests that ONLY care about the cart page (smoke, navigation-back) use the
// `cartPage` fixture and navigate via page.goto() in the test body.

test.describe("Cart page", () => {
  // ─── SMOKE: Does the cart page load? ────────────────────────────────────────
  //
  // Risk: Navigation to the cart broke entirely.
  // We navigate directly to /cart.html — testing the page load itself,
  // not the header navigation flow (that gets its own test below).
  test("cart page loads and displays the Your Cart heading", async ({
    cartPage,
  }) => {
    await cartPage.page.goto("/cart.html");
    await expect(cartPage.pageHeading).toHaveText("Your Cart");
  });

  // ─── NAVIGATION: Does clicking the cart icon take you to the cart? ──────────
  //
  // Risk: The cart link in the header is broken or points to the wrong URL.
  // This is distinct from the above test — the page can load fine at /cart.html
  // directly while the header link itself is broken.
  //
  // This exercises the real user path: inventory → click cart icon → cart.
  test("clicking the cart icon navigates to the cart page", async ({
    productsPage,
  }) => {
    await productsPage.header.goToCart();

    await expect(productsPage.page).toHaveURL(/cart\.html/);
  });

  // ─── PERSISTENCE: Does a product added to the cart appear there? ────────────
  //
  // Risk: add-to-cart updates the badge but the product is not stored in the
  // cart. Badge update and cart persistence are two distinct mechanisms.
  //
  // Flow: add product on inventory → navigate to cart → assert cart content.
  // CartPage is constructed inline after navigation — the page is already on
  // /cart.html, so the locators resolve correctly.
  //
  // Assertions: name AND price together — a cart that shows the right name
  // but wrong price, or vice versa, is a real data integrity bug.
  test("product added to cart appears with correct name and price", async ({
    productsPage,
    page,
  }) => {
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    const cartPage = new CartPage(page);
    const item = cartPage.getItem("Sauce Labs Backpack");

    await expect(item.name).toHaveText("Sauce Labs Backpack");
    await expect(item.price).toHaveText("$29.99");
  });

  // ─── DATA INTEGRITY: Is the quantity correct? ───────────────────────────────
  //
  // Risk: Cart shows the right product but the quantity is wrong.
  // SauceDemo gives each product exactly one slot — quantity is always "1".
  test("cart shows quantity of 1 for a single added product", async ({
    productsPage,
    page,
  }) => {
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    const cartPage = new CartPage(page);
    await expect(cartPage.getItem("Sauce Labs Backpack").quantity).toHaveText(
      "1",
    );
  });

  // ─── REMOVE: Can a user remove an item? ─────────────────────────────────────
  //
  // Risk: The Remove button doesn't work, or the item disappears visually
  // but the badge stays, or the DOM doesn't update correctly.
  //
  // Assertions:
  // - cartItems count is 0 → element truly removed from DOM (not just hidden)
  // - cart badge is hidden → empty cart must show no badge (not "0")
  test("user can remove a product from the cart", async ({
    productsPage,
    page,
  }) => {
    await productsPage.getProduct("Sauce Labs Backpack").addToCart();
    await productsPage.header.goToCart();

    const cartPage = new CartPage(page);
    await cartPage.getItem("Sauce Labs Backpack").remove();

    await expect(cartPage.cartItems).toHaveCount(0);
    await expect(page.getByTestId("shopping-cart-badge")).toBeHidden();
  });

  // ─── NAVIGATION BACK: Does Continue Shopping work? ──────────────────────────
  //
  // Risk: "Continue Shopping" button is broken or navigates to the wrong place.
  // Starting on an empty cart — we're testing navigation, not cart content.
  test("Continue Shopping button returns user to the inventory page", async ({
    cartPage,
  }) => {
    await cartPage.page.goto("/cart.html");
    await cartPage.continueShopping();

    await expect(cartPage.page).toHaveURL(/inventory\.html/);
  });
});
