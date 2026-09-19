import { type Locator, type Page } from "@playwright/test";

// CheckoutOverviewPage owns the review screen at /checkout-step-two.html.
// This page is entirely READ-ONLY from the user's perspective — no form inputs.
// The test concern here is data integrity: does the summary match what was added?
//
// Note: product items on this page use the SAME data-test attributes as the
// cart page ("inventory-item", "inventory-item-name", etc.). We don't create a
// new component for them — they are already readable directly via locators.
// Only introduce a component when the same scoped-locator pattern is needed
// in multiple tests. For overview, we just need a few spot-check assertions.
export class CheckoutOverviewPage {
  readonly page: Page;
  readonly pageHeading: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageHeading = page.getByTestId("title");

    // Financial summary locators — all confirmed by DOM inspection.
    // These contain full strings like "Item total: $29.99", "Tax: $2.40",
    // "Total: $32.39". We use toContainText() in tests rather than
    // toHaveText() so the assertion doesn't break if the currency symbol
    // position or spacing changes.
    this.subtotalLabel = page.getByTestId("subtotal-label");
    this.taxLabel = page.getByTestId("tax-label");
    this.totalLabel = page.getByTestId("total-label");

    this.finishButton = page.getByTestId("finish");
    this.cancelButton = page.getByTestId("cancel");
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
