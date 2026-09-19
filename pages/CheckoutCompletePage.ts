import { type Locator, type Page } from "@playwright/test";

// CheckoutCompletePage owns the confirmation screen at /checkout-complete.html.
// Its only responsibility is confirming the order went through. There are no
// interactive elements except "Back Home" — and we don't need to test that
// navigation in the checkout suite (it belongs in a navigation-focused test
// if ever needed).
export class CheckoutCompletePage {
  readonly page: Page;
  readonly pageHeading: Locator;
  // The <h2> inside the confirmation — "Thank you for your order!"
  // This is the single most important assertion on this page.
  readonly confirmationHeader: Locator;
  readonly confirmationText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageHeading = page.getByTestId("title");
    this.confirmationHeader = page.getByTestId("complete-header");
    this.confirmationText = page.getByTestId("complete-text");
  }
}
