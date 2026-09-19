import { test, expect } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { users } from "../test-data/users";

test("LOGIN-001 - valid user can login successfully", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await page.goto("/");

  await loginPage.login(users.standard.username, users.standard.password);

  await expect(page.getByTestId("title")).toHaveText("Products");
});

test("LOGIN-002 - user cannot login with invalid password", async ({
  page,
}) => {
  const loginPage = new LoginPage(page);

  await page.goto("/");

  await loginPage.login(users.standard.username, "wrong_password");

  await expect(loginPage.errorMessage).toContainText(
    "Epic sadface: Username and password do not match any user in this service",
  );
});

test("LOGIN-003 - username is required", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await page.goto("/");

  await loginPage.login("", users.standard.password);

  await expect(loginPage.errorMessage).toContainText(
    "Epic sadface: Username is required",
  );
});

test("LOGIN-004 - password is required", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await page.goto("/");

  await loginPage.login(users.standard.username, "");

  await expect(loginPage.errorMessage).toContainText(
    "Epic sadface: Password is required",
  );
});

test("LOGIN-005 - locked user cannot login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await page.goto("/");

  await loginPage.login(users.lockedOut.username, users.lockedOut.password);

  await expect(loginPage.errorMessage).toContainText(
    "Epic sadface: Sorry, this user has been locked out.",
  );
});

test("LOGIN-006 - unauthenticated user cannot access inventory page directly", async ({
  page,
}) => {
  const loginPage = new LoginPage(page);

  // Attempt direct access to a protected route without authentication
  await page.goto("/inventory.html");

  // SauceDemo route guard displays the login form with an access error
  await expect(loginPage.errorMessage).toContainText(
    "Epic sadface: You can only access '/inventory.html' when you are logged in.",
  );
  await expect(loginPage.loginButton).toBeVisible();
});
