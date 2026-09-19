import { test, expect } from "../fixtures/testFixtures";

// All tests in this file use the `productsPage` fixture, which:
//   1. Restores the authenticated storageState (cookie injected by the chromium project)
//   2. Navigates to /inventory.html before the test body runs
// This guarantees every test here starts in the same known state,
// regardless of test order or parallelism.

test.describe("Products page", () => {
  // ─── SMOKE: Did the page load at all? ───────────────────────────────────────
  //
  // Risk: Auth broke, navigation broke, or the SauceDemo server returned an
  // error page. If this test fails, every other products test would also fail
  // for the wrong reason — so this acts as an early-warning signal.
  //
  // Locator: pageHeading uses getByTestId("title"). SauceDemo renders the page
  // title as <span class="title" data-test="title">Products</span> without an
  // accessible heading role, so getByRole("heading") does not match it.
  // data-test="title" provides an explicit, stable test contract across pages.
  //
  // Assertion: toBeVisible() is a web-first assertion — it auto-retries until
  // the element appears or the timeout expires. No manual waiting needed.
  test("products page loads and displays the Products heading", async ({
    productsPage,
  }) => {
    await expect(productsPage.pageHeading).toBeVisible();
  });

  // ─── DATA LOADING: Are products actually rendering? ─────────────────────────
  //
  // Risk: The auth cookie is valid but the product API/data source returns
  // nothing. The page loads (heading is visible) but the list is empty.
  // This test catches that specific failure independently.
  //
  // SauceDemo always shows exactly 6 products for standard_user.
  // Asserting the count creates a clear contract: if SauceDemo changes the
  // product set, this test will flag it immediately.
  //
  // Locator: productCards uses getByTestId("inventory-item") — an explicit
  // test contract attribute. It is scoped to individual product containers,
  // not the whole page, so counting it is precise.
  //
  // Assertion: toHaveCount() auto-retries. It will wait for all 6 cards to
  // appear in the DOM rather than snapshotting whatever exists at call time.
  test("products page displays all 6 products", async ({ productsPage }) => {
    await expect(productsPage.productCards).toHaveCount(6);
  });

  // ─── DATA INTEGRITY: Is the right data displayed for a specific product? ────
  //
  // Risk: The page loads and shows 6 cards, but the product data is wrong
  // (wrong name, wrong price). This matters because users make purchase
  // decisions based on both pieces of information.
  //
  // We test one specific product rather than all six because:
  // - Testing all six would be repetitive and slow
  // - One representative case gives high confidence
  // - If the data loading mechanism is broken, it will be broken for all products
  //
  // Locator: getProduct() filters productCards by the visible name text.
  // card.name and card.price are scoped to that single card — no ambiguity.
  //
  // Assertion: toHaveText() does an exact text match and auto-retries.
  // We assert both name AND price together because they are logically related
  // pieces of data for the same product.
  test("Sauce Labs Backpack displays correct name and price", async ({
    productsPage,
  }) => {
    const backpack = productsPage.getProduct("Sauce Labs Backpack");

    await expect(backpack.name).toHaveText("Sauce Labs Backpack");
    await expect(backpack.price).toHaveText("$29.99");
  });

  // ─── CORE FLOW: Can a user add a single product to the cart? ────────────────
  //
  // Risk: The add-to-cart button is broken, the cart state does not update,
  // or the badge does not appear. This is the most fundamental e-commerce
  // interaction — it must work before checkout is even possible.
  //
  // Locator: addToCartButton uses getByRole("button", { name: "Add to cart" })
  // scoped inside the product card. This matches exactly what a user sees and
  // clicks. It avoids CSS selectors that would break on style changes.
  //
  // Assertions:
  // - cartBadge toHaveText("1"): verifies the global cart counter updated
  // - We already confirmed the product name in the previous test, so we don't
  //   repeat that assertion here. Each test has a single clear responsibility.
  test("standard user can add a product to the cart", async ({
    productsPage,
  }) => {
    const backpack = productsPage.getProduct("Sauce Labs Backpack");

    await backpack.addToCart();

    await expect(productsPage.header.cartBadge).toHaveText("1");
  });

  // ─── ACCUMULATION: Does the cart correctly count multiple products? ──────────
  //
  // Risk: The cart badge only ever shows "1" regardless of how many products
  // are added, or it shows the wrong total. This is a distinct risk from the
  // previous test — the single-item case could work while the accumulation
  // logic is broken.
  //
  // We add TWO different products (not the same product twice) because
  // SauceDemo does not support quantity — adding the same product twice
  // would not produce a badge of "2". Two distinct products is the realistic
  // multi-item scenario.
  //
  // Assertion: badge toHaveText("2") — the contract is clear: two adds
  // must produce a count of two.
  test("standard user can add multiple products to the cart", async ({
    productsPage,
  }) => {
    const backpack = productsPage.getProduct("Sauce Labs Backpack");
    const bikeLight = productsPage.getProduct("Sauce Labs Bike Light");

    await backpack.addToCart();
    await bikeLight.addToCart();

    await expect(productsPage.header.cartBadge).toHaveText("2");
  });

  // ─── REMOVAL & STATE TOGGLE: Can a product be removed directly from inventory?
  //
  // Risk: The card allows adding an item, but the "Remove" state transition is
  // broken on the catalog view, or clicking Remove fails to decrement/hide the
  // cart badge. Users should be able to toggle item selection without opening
  // the cart page.
  //
  // Flow: Add item on inventory → verify badge "1" and button changes to "Remove"
  // → click Remove on the card → verify badge is hidden and button reverts to
  // "Add to cart".
  test("PROD-006 - standard user can remove an added product directly from inventory", async ({
    productsPage,
  }) => {
    const backpack = productsPage.getProduct("Sauce Labs Backpack");

    // Add product to cart
    await backpack.addToCart();
    await expect(productsPage.header.cartBadge).toHaveText("1");
    await expect(backpack.removeButton).toBeVisible();

    // Remove directly from the card
    await backpack.remove();
    await expect(productsPage.header.cartBadge).toBeHidden();
    await expect(backpack.addToCartButton).toBeVisible();
  });
});
