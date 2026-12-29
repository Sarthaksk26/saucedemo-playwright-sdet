import { test, expect } from "@playwright/test";
import { assert } from "console";

// Authentication lives in its own file � not in products.spec.ts.
//
// Why separate files?
// In a real API, authentication is its own resource boundary (/auth/*).
// Mixing auth tests into a products test file creates a false coupling:
// auth tests should pass or fail independently of product tests.
// Keeping them separate makes failures easier to diagnose in CI output.
//
// This is the same principle we applied to UI tests:
// login.spec.ts is separate from products.spec.ts.

const BASE_URL = "https://dummyjson.com";

test.describe("DummyJSON Auth API", () => {
  test("DUMMYJSON-008 � POST /auth/login with valid credentials returns an access token", async ({
    request,
  }) => {
    // Authentication flow at the API layer:
    //   Step 1 � POST credentials to /auth/login ? server returns a token
    //   Step 2 � Include that token in subsequent requests as a Bearer token
    //
    // This test covers Step 1. Step 2 (authenticated requests) is demonstrated below.
    //
    // DummyJSON provides a built-in test user: username "emilys", password "emilyspass".
    // No signup or API key required � this is intentional for learning projects.
    const response = await request.post(`${BASE_URL}/auth/login`, {
      data: {
        username: "emilys",
        password: "emilyspass",
      },
    });

    expect(response.status()).toBe(200);
    expect(response.ok()).toBe(true);

    const body = await response.json();

    // `accessToken` is the Bearer token. We assert:
    // - It exists (not undefined or null)
    // - It is a string (the correct type for a JWT or opaque token)
    // - It has meaningful length (a real token is never an empty string)
    //
    // We do NOT assert the exact token value � tokens are cryptographically generated
    // and change on every login. Asserting "token === 'abc123'" would be a brittle test.
    expect(body.accessToken).toBeDefined();
    expect(typeof body.accessToken).toBe("string");
    expect(body.accessToken.length).toBeGreaterThan(0);

    // The server also echoes back user identity fields.
    // Assert the username matches what we submitted � a basic integrity check.
    expect(body.username).toBe("emilys");
    expect(body.email).toEqual(expect.any(String));
  });

  test("DUMMYJSON-009 � authenticated GET /auth/me returns the current user profile", async ({
    request,
  }) => {
    // This test demonstrates Step 2 of the auth flow: using the token from Step 1.
    //
    // Pattern: login first to obtain a token, then use that token in the next request.
    // This is the foundation of *stateful* API test sequences � the output of one
    // request becomes the input of the next.
    //
    // Note: we are calling TWO endpoints in one test because the second request is
    // *meaningless without the first*. They represent a single logical user journey:
    // "log in, then read my own profile." This is not test coupling � it is a workflow.

    // --- Step 1: obtain the access token ---
    const loginResponse = await request.post(`${BASE_URL}/auth/login`, {
      data: {
        username: "emilys",
        password: "emilyspass",
      },
    });
    expect(loginResponse.status()).toBe(200);

    const loginBody = await loginResponse.json();
    const token = loginBody.accessToken as string;

    // Verify the token exists before we attempt to use it.
    // If this fails, the subsequent authenticated request would also fail �
    // but for a different reason. Failing early gives a clearer error message.
    expect(token).toBeDefined();
    expect(token.length).toBeGreaterThan(0);

    // --- Step 2: call an authenticated endpoint using the token ---
    // The Authorization header carries the token using the "Bearer" scheme.
    // Format is always: "Bearer <token>" � with exactly one space.
    // The server validates this header and returns the profile for the token owner.
    const meResponse = await request.get(`${BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(meResponse.status()).toBe(200);
    expect(meResponse.ok()).toBe(true);

    const meBody = await meResponse.json();

    // The /auth/me endpoint returns the profile of whoever owns the token.
    // We logged in as "emilys", so the profile must belong to that user.
    expect(meBody.username).toBe("emilys");
    expect(meBody.email).toEqual(expect.any(String));
    expect(meBody.id).toBeGreaterThan(0);
  });
});

 test("DUMMYJSON-010 — GET /auth/me with invalid Bearer token returns 401", async ({
  request,
}) => {
  const response = await request.get(`${BASE_URL}/auth/me`, {
    headers: { Authorization: "Bearer invalid-token" },
  });

  expect(response.status()).toBe(401);
  expect(response.ok()).toBe(false);
});

test("DUMMYJSON-011 — GET /auth/me without Authorization header returns 401", async ({
  request,
}) => {
  const response = await request.get(`${BASE_URL}/auth/me`);

  expect(response.status()).toBe(401);
  expect(response.ok()).toBe(false);
});

test("DUMMYJSON-012 — Post /auth/login with wrong password returns 400", async ({
  request,
}) => {
  const response = await request.post( `${BASE_URL}/auth/login`, {
    data:{
      data: {
        username: "emilys",
        password: "wrong password",
      },
    }
  });

  expect(response.status()).toBe(400);
  expect(response.ok()).toBe(false);
});