import { type Locator, type Page } from "@playwright/test";

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    // getByTestId uses data-test="username" — an explicit test contract.
    // Preferred over getByPlaceholder because placeholder text can change
    // for UX reasons without breaking the test contract.
    this.usernameInput = page.getByTestId("username");
    this.passwordInput = page.getByTestId("password");

    this.loginButton = page.getByRole("button", { name: "Login" });

    // data-test="error" is SauceDemo's consistent error banner pattern,
    // used on the login form and all checkout forms.
    this.errorMessage = page.getByTestId("error");
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
