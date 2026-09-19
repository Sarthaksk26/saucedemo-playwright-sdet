import { type Locator, type Page } from "@playwright/test";

// The Header appears on every page of the application — inventory, cart,
// checkout. Rather than duplicating cartBadge and cartLink in every page
// object, we extract it into one component that any page can compose.
//
// This follows the same principle as ProductCard: one component, one
// responsibility, scoped locators, composable anywhere.
export class Header {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(page: Page) {
    // data-test="shopping-cart-link" — the clickable anchor wrapping the icon.
    // This is what a user actually clicks to go to the cart.
    this.cartLink = page.getByTestId("shopping-cart-link");

    // data-test="shopping-cart-badge" — the number bubble on the icon.
    // Only visible when the cart has at least one item.
    this.cartBadge = page.getByTestId("shopping-cart-badge");
  }

  // Navigates to the cart page by clicking the cart icon.
  // Using click() here rather than page.goto('/cart.html') because this
  // tests the actual navigation path a user takes, not just the URL.
  async goToCart(): Promise<void> {
    await this.cartLink.click();
  }
}
