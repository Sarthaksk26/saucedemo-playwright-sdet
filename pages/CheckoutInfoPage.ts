import { type Locator, type Page } from "@playwright/test";

// CheckoutInfoPage owns the "Your Information" form at /checkout-step-one.html.
// This is the only checkout page with user input — the only one that can fail
// due to bad/missing data. Validation logic is the primary test concern here.
export class CheckoutInfoPage {
  readonly page: Page;
  readonly pageHeading: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  // The error banner uses the same data-test="error" pattern as the login page.
  // SauceDemo is consistent about this across all forms.
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageHeading = page.getByTestId("title");

    // Inputs: data-test attributes confirmed by DOM inspection.
    // Using getByTestId over getByPlaceholder because data-test attributes
    // are an explicit test contract — they won't change if placeholder text
    // is updated for UX reasons.
    this.firstNameInput = page.getByTestId("firstName");
    this.lastNameInput = page.getByTestId("lastName");
    this.postalCodeInput = page.getByTestId("postalCode");

    // The Continue button is an <input type="submit">, not a <button>.
    // getByTestId("continue") is the safest locator here — getByRole("button")
    // would not match an input[type=submit] without extra configuration.
    this.continueButton = page.getByTestId("continue");
    this.cancelButton = page.getByTestId("cancel");

    this.errorMessage = page.getByTestId("error");
  }

  // Fills all three fields and clicks Continue.
  // Having this as a method prevents each test from repeating three fill() calls.
  // We keep it small: just the three fills and one click. No assertion here —
  // assertions belong in tests, not in page objects.
  async fill(
    firstName: string,
    lastName: string,
    postalCode: string,
  ): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
