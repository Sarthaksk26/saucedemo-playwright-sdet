# Playwright SDET Automation Framework

[![Playwright Tests](https://github.com/Sarthaksk26/saucedemo-playwright-sdet/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Sarthaksk26/saucedemo-playwright-sdet/actions/workflows/playwright.yml)

A portfolio-grade test automation framework demonstrating modern testing practices using Playwright and TypeScript. This repository is a job-ready demonstration project covering UI automation, REST API testing, Page Object Model (POM), component-based architecture, and CI/CD integration.

## What This Project Demonstrates

- Playwright
- TypeScript
- POM (Page Object Model)
- Component objects
- Fixtures
- Authentication/storageState
- UI automation
- REST API automation
- Test design (isolation, boundaries)
- Locator engineering
- HTML reporting
- Trace debugging
- GitHub Actions CI/CD
- AI-assisted testing knowledge

## Tech Stack

- **Framework:** Playwright Test (`@playwright/test`)
- **Language:** TypeScript
- **Runtime:** Node.js
- **CI/CD:** GitHub Actions

## Architecture

The framework is structured to separate concerns, ensure test isolation, and promote code reuse.

```mermaid
graph TD
    A[GitHub Actions CI] --> B[Playwright Test Runner]
    B --> C[Setup Project]
    B --> D[Chromium Project UI]
    B --> E[Login Project UI]
    B --> F[API Project]
    
    C -- "Generates storageState" --> D
    
    D --> G[Page Objects & Fixtures]
    E --> G
    
    G --> H[SauceDemo Web App]
    F --> I[DummyJSON REST API]
```

**Repository Structure:**

```text
saucedemo-project/
├── .github/workflows/   # GitHub Actions CI pipeline
├── components/          # Reusable UI components (Header, ProductCard, CartItem)
├── fixtures/            # Playwright custom test fixtures
├── pages/               # Page Object Models
├── test-data/           # Static test data (users, checkout data)
├── tests/               # UI and API test files
│   ├── api/             # DummyJSON API tests
│   └── auth.setup.ts    # Global authentication setup
├── playwright.config.ts # Playwright project configuration
├── package.json         # Dependencies and npm scripts
└── README.md            # Project documentation
```

## Test Coverage

The project contains **34 unique tests** across UI and API domains.

**UI Automation (24 tests):**
- Login (6 tests)
- Products (6 tests)
- Cart (6 tests)
- Checkout (6 tests)

**API Automation (9 tests):**
- Products CRUD (7 tests)
- Auth (2 tests)

*Note: There is exactly 1 authentication setup dependency test that runs before the authenticated UI tests.*

## Authentication Strategy

The framework optimizes test execution by sharing authentication state across tests that require it.

1. `auth.setup.ts` logs in once using the `setup` Playwright project.
2. The session is saved to `playwright/.auth/user.json` (gitignored).
3. The `chromium` project injects this `storageState`, allowing authenticated tests (Products, Cart, Checkout) to start already logged in.
4. The `login` project runs unauthenticated tests separately, bypassing the `storageState` to verify the login page behavior explicitly.

## Locator Strategy

Locators are chosen based on the application's actual DOM and testing contracts to ensure resilience:

- **`getByTestId()`:** Used when explicit `data-test` attributes (the SauceDemo contract) are present.
- **`getByRole()`:** Used for semantic interactive elements (e.g., buttons, textboxes) when appropriate accessible names are available.
- **Locator filtering (`.filter({ has: ... })`):** Used to identify specific items within a list deterministically, avoiding brittle positional logic like `.nth()`.
- **Component scoping:** Locators are scoped within specific components (e.g., finding the "Remove" button *inside* a specific cart item) to prevent strict-mode ambiguity.

## API Testing

**DummyJSON is a separate API automation target used to demonstrate REST API testing concepts. It is not the backend of SauceDemo.**

The API suite tests `https://dummyjson.com` to demonstrate:
- HTTP Methods: GET, POST, PATCH, DELETE
- Status code assertions (200, 201, 404)
- Path and query parameters
- Negative testing (e.g., handling 404 Not Found)
- Authentication flows
- JSON payload schema and data integrity validation

*Note: DummyJSON mutation operations (POST, PATCH, DELETE) are simulated by the server. They respond with success but do not persist changes across requests.*

## Reporting & Debugging

- **HTML Reporter:** Enabled by default to generate detailed test execution reports.
- **Trace Viewer:** Configured to capture a full trace (`on-first-retry`) in CI environments to aid in debugging without adding overhead to passing runs.
- **Local Debugging:** Can be explicitly requested via CLI flags (`--debug` or `--trace on`).

## CI/CD

Continuous Integration is handled via GitHub Actions. The workflow runs on pushes and pull requests to `main`/`master` branches.

- Checks out the code and installs Node dependencies.
- Installs Playwright browsers.
- Executes the full test suite.
- Uploads the `playwright-report` as an artifact for 30 days upon completion (pass or fail).
- The current workflow focuses on Chromium for faster feedback.

## AI-Assisted Testing

This project incorporates knowledge of modern AI-assisted testing workflows. It demonstrates:

- AI-assisted test scenario analysis (evaluating coverage gaps using risk-based KEEP/DEFER/REJECT methodology).
- Critical evaluation of AI-generated scenarios against actual business requirements.
- Conceptual knowledge of Playwright MCP (Model Context Protocol) and Test Agents (planner, generator, healer).
- The necessity of human validation for AI-generated locators, assertions, and test boundaries.

*Note: This is a deterministic framework. It does not integrate Playwright MCP directly, nor is it an autonomous or self-healing testing system.*

## How to Run

1. Clone the repository.
2. Install dependencies: `npm install`
3. Install Playwright browsers: `npx playwright install`
4. Run tests using the commands below.

## Test Commands

The following scripts are configured in `package.json`:

- `npm test` - Runs the full test suite (UI and API).
- `npm run test:ui` - Runs only the UI tests (Chromium and Login projects).
- `npm run test:api` - Runs only the API tests (DummyJSON).
- `npm run typecheck` - Runs the TypeScript compiler to check for type errors without emitting files.
- `npm run test:headed` - Runs the tests in headed mode to watch execution visually.
- `npm run test:debug` - Runs tests in debug mode with the Playwright Inspector.

## Known Limitations

- SauceDemo is a demo application, not a complex real-world e-commerce site.
- DummyJSON is a separate API target; its write operations are simulated and do not persist data.
- Current browser coverage is Chromium-focused.
- No visual regression testing framework is implemented.
- No Playwright MCP integration or autonomous self-healing system is active in the repository.

## Future Improvements

- Add Firefox and WebKit to the CI matrix for cross-browser coverage.
- Implement stronger API schema validation (e.g., using Zod).
- Expand test coverage with additional meaningful business scenarios.
