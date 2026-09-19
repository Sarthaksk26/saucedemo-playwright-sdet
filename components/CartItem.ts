import { type Locator } from "@playwright/test";

// CartItem represents one product row inside the cart page.
// It is a sibling of ProductCard, not a subclass of it.
//
// Why not extend ProductCard?
// ProductCard was designed for the inventory page context. It has an
// "Add to cart" button. CartItem has a "Remove" button and a quantity
// display — different controls, different context, same product data.
// Inheritance would force us to carry "Add to cart" into a context where
// it doesn't exist, causing confusion and potential locator errors.
// Composition (receiving a scoped locator) is the correct pattern here.
//
// Note that name and price use the SAME data-test attributes as ProductCard
// ("inventory-item-name", "inventory-item-price"). SauceDemo reuses these
// attributes consistently across pages — this is deliberate and correct.
export class CartItem {
  readonly item: Locator;
  readonly name: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly removeButton: Locator;

  constructor(item: Locator) {
    this.item = item;
    this.name = item.getByTestId("inventory-item-name");
    this.price = item.getByTestId("inventory-item-price");

    // data-test="item-quantity" — the quantity label (e.g. "1").
    // SauceDemo does not support multiple quantities of the same item,
    // so this will always be "1" per line item.
    this.quantity = item.getByTestId("item-quantity");

    // The Remove button's data-test is product-specific:
    // e.g. "remove-sauce-labs-backpack".
    // Using getByRole scoped inside the cart item is cleaner — it doesn't
    // couple the locator to a specific product name, and it correctly
    // describes what a user sees and interacts with.
    this.removeButton = item.getByRole("button", { name: "Remove" });
  }

  async remove(): Promise<void> {
    await this.removeButton.click();
  }
}
