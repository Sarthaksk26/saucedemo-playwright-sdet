import { type Locator, type Page } from "@playwright/test";
import { CartItem } from "../components/CartItem";

export class CartPage {
  readonly page: Page;
  readonly pageHeading: Locator;
  readonly cartItems: Locator;
  readonly continueShoppingButton: Locator;
  readonly checkoutButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // Same pattern as ProductsPage — the title span uses data-test="title"
    // across all pages, but the text content changes per page ("Your Cart"
    // vs "Products"). We don't put "Your Cart" into the locator definition
    // here — we let the test assert the text. The POM declares WHERE to look;
    // the test declares WHAT we expect.
    this.pageHeading = page.getByTestId("title");

    // KEY FINDING: SauceDemo reuses data-test="inventory-item" for cart rows —
    // the same attribute used on the products page. There is NO data-test="cart-item".
    // This was confirmed by DOM inspection. Using the correct attribute here.
    this.cartItems = page.getByTestId("inventory-item");

    // These buttons have their own data-test attributes (confirmed by DOM inspection).
    // getByTestId is more precise than getByRole+name because it won't break
    // if the button text changes for localisation.
    this.continueShoppingButton = page.getByTestId("continue-shopping");
    this.checkoutButton = page.getByTestId("checkout");
  }

  // Returns a CartItem component scoped to the cart row for a given product
  // name. Same filtering pattern as ProductsPage.getProduct() — consistent
  // across the framework.
  getItem(productName: string): CartItem {
    const item = this.cartItems.filter({
      has: this.page
        .getByTestId("inventory-item-name")
        .filter({ hasText: productName }),
    });
    return new CartItem(item);
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
