import { test, expect } from "@playwright/test";

const BASE_URL = "https://dummyjson.com";

test.describe("DummyJSON Products API", () => {
  test("DUMMYJSON-001 — GET /products returns a product list with status 200", async ({
    request,
  }) => {
    // Send a GET request to the products endpoint.
    // `request` is Playwright's built-in APIRequestContext — no browser launched.
    const response = await request.get(`${BASE_URL}/products`);

    // --- Status assertions ---
    // response.status() returns the raw HTTP status code (e.g. 200, 404, 500).
    expect(response.status()).toBe(200);

    // response.ok() is a convenience boolean: true when status is 200–299.
    // Both assertions are intentional: status() is explicit, ok() is readable.
    expect(response.ok()).toBe(true);

    // --- Body assertions ---
    // response.json() parses the response body as JSON.
    // It returns a Promise, so we await it.
    const body = await response.json();

    // The API returns { products: [...], total: 194, skip: 0, limit: 30 }
    // `total` is the full catalog count, independent of pagination.
    expect(body.total).toBeGreaterThan(0);

    // `products` is the array of items on this page.
    // We verify it is a non-empty array — the page returned data.
    expect(Array.isArray(body.products)).toBe(true);
    expect(body.products.length).toBeGreaterThan(0);

    // Spot-check that the first item has the expected product shape.
    // toMatchObject() does a partial match — extra fields are allowed.
    const firstProduct = body.products[0];
    expect(firstProduct).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      price: expect.any(Number),
      category: expect.any(String),
    });
  });

  test("DUMMYJSON-002 — GET /products/:id returns the correct single product", async ({
    request,
  }) => {
    // Path parameter: the `1` is embedded in the URL path itself.
    // This tells the API: "give me the specific resource identified by id=1".
    // Compare to 001's `/products` which returned a *collection*.
    const response = await request.get(`${BASE_URL}/products/1`);

    expect(response.status()).toBe(200);
    expect(response.ok()).toBe(true);

    const body = await response.json();

    // Single-resource response shape is different from the list response.
    // 001: body = { products: [...], total, skip, limit }  ← wrapper object
    // 002: body = { id, title, price, ... }               ← the product directly
    // Calling body.products here would return undefined — the wrapper doesn't exist.

    // We called /products/1, so we KNOW the id will be 1.
    // When a value is deterministic and known, assert the exact value — not expect.any().
    // expect.any() is a fallback for values that are genuinely unpredictable.
    expect(body.id).toBe(1);

    // `title` can be any string — we don't hardcode product names because the
    // API owner could update them. We assert type, not exact content.
    expect(body.title).toEqual(expect.any(String));
    expect(body.title.length).toBeGreaterThan(0); // non-empty string

    // Price is a number greater than zero. We don't hardcode 9.99 because
    // prices are business data that can legitimately change.
    expect(body.price).toBeGreaterThan(0);

    // Category must be a non-empty string — represents a product classification.
    expect(body.category).toEqual(expect.any(String));
    expect(body.category.length).toBeGreaterThan(0);

    // Stock must be a non-negative integer (0 = out of stock, still valid).
    expect(body.stock).toBeGreaterThanOrEqual(0);

    // Rating is a decimal between 0 and 5 — a meaningful range boundary check.
    expect(body.rating).toBeGreaterThanOrEqual(0);
    expect(body.rating).toBeLessThanOrEqual(5);
  });

  test("DUMMYJSON-003 — GET /products/search returns filtered results for a query", async ({
    request,
  }) => {
    // Query parameters are passed via the `params` option — NOT by appending ?q=phone
    // to the URL string manually. Playwright encodes them correctly and safely.
    //
    // Why not just write `${BASE_URL}/products/search?q=phone`?
    // Because if the search term contained spaces or special characters (e.g. "red lipstick"),
    // manual string building would produce a malformed URL. The `params` option handles
    // URL encoding automatically: { q: "red lipstick" } → ?q=red%20lipstick
    const response = await request.get(`${BASE_URL}/products/search`, {
      params: { q: "phone" },
    });

    expect(response.status()).toBe(200);
    expect(response.ok()).toBe(true);

    const body = await response.json();

    // The search endpoint returns the same wrapper shape as the list endpoint:
    // { products: [...], total: N, skip: 0, limit: N }
    // `total` here is the count of matched products — not the full catalog count.
    expect(body.total).toBeGreaterThan(0);
    expect(Array.isArray(body.products)).toBe(true);
    expect(body.products.length).toBeGreaterThan(0);

    // IMPORTANT — failed assertion and what we learned from it:
    // Our first attempt asserted `title.toLowerCase().toContain("phone")`.
    // That failed because DummyJSON searches across *multiple fields*: title, category,
    // description, and tags. "Apple AirPods Max Silver" matched because it belongs to
    // the "mobile-accessories" category, associated with phone accessories.
    //
    // A good assertion must match the *actual contract* of the API, not an assumption
    // about it. Asserting a stricter rule than the API follows is an over-constraint —
    // it causes false failures, not real bug catches.
    //
    // Correct approach: verify that *filtering occurred* (the result count is less than
    // the full catalog size of 194) and that every result is a structurally valid product.
    // This validates the API did real work without over-specifying its internal logic.
    expect(body.total).toBeLessThan(194); // filtering reduced the full 194-product catalog
    for (const product of body.products) {
      expect(product).toMatchObject({
        id: expect.any(Number),
        title: expect.any(String),
        price: expect.any(Number),
      });
    }
  });

  test("DUMMYJSON-004 — POST /products/add creates a new product and returns 201", async ({
    request,
  }) => {
    // POST is a write verb. We send a request body containing the new resource's data.
    // Playwright's `.data` option serialises the object to JSON and automatically sets
    // the Content-Type: application/json header — you don't need to set it manually.
    const response = await request.post(`${BASE_URL}/products/add`, {
      data: {
        title: "Playwright API Test Product",
        price: 29.99,
        category: "test-automation",
        stock: 100,
      },
    });

    // A successful resource creation returns 201 Created — NOT 200 OK.
    // The distinction matters:
    //   200 OK     → the request succeeded, something was retrieved or processed
    //   201 Created → the request succeeded AND a new resource was created as a result
    // If you assert 200 on a create endpoint you're accepting an incorrect status code.
    expect(response.status()).toBe(201);
    expect(response.ok()).toBe(true); // 201 is within the 200–299 range, so ok() is true

    const body = await response.json();

    // The server-echo pattern: the API returns the submitted fields back to confirm
    // it stored exactly what we sent. Assert these exact values because WE sent them —
    // they are not unpredictable.
    expect(body.title).toBe("Playwright API Test Product");
    expect(body.price).toBe(29.99);
    expect(body.category).toBe("test-automation");
    expect(body.stock).toBe(100);

    // `id` is server-generated — we can't predict the exact value.
    // We assert it is a number greater than 0, meaning the server assigned a valid ID.
    // DummyJSON simulates this: real APIs auto-increment or generate UUIDs.
    expect(body.id).toBeGreaterThan(0);
  });

  test("DUMMYJSON-005 — PATCH /products/:id updates only the specified fields", async ({
    request,
  }) => {
    // PATCH vs PUT — a critical distinction in REST API design:
    //
    //   PUT   /products/1  →  replace the entire resource with the request body.
    //                         Fields you omit are deleted or reset to defaults.
    //
    //   PATCH /products/1  →  merge the request body into the existing resource.
    //                         Fields you omit are left exactly as they were.
    //
    // Use PATCH when you want to change one or two fields without knowing or sending
    // the full resource. Use PUT when you are replacing a resource entirely.
    //
    // Here we update only `price`. We do NOT send title, category, stock, etc.
    const response = await request.patch(`${BASE_URL}/products/1`, {
      data: { price: 999.99 },
    });

    expect(response.status()).toBe(200);
    expect(response.ok()).toBe(true);

    const body = await response.json();

    // The field we changed — assert the new value is reflected in the response.
    expect(body.price).toBe(999.99);

    // Fields we did NOT send — they must still exist in the response.
    // If the server treated PATCH like PUT (wiping unsent fields), these would be
    // undefined or missing. Asserting them here catches that implementation bug.
    expect(body.id).toBe(1);
    expect(body.title).toEqual(expect.any(String));
    expect(body.category).toEqual(expect.any(String));
  });

  test("DUMMYJSON-006 — DELETE /products/:id removes the product", async ({
    request,
  }) => {
    // DELETE requests have no request body — you identify the resource in the URL.
    // Two common patterns real APIs use after a DELETE:
    //
    //   Pattern A: 204 No Content — success, nothing to return. Body is empty.
    //   Pattern B: 200 OK with a confirmation object — success, here is what was deleted.
    //
    // DummyJSON uses Pattern B, returning { isDeleted: true, deletedOn: "..." }.
    // This is common in audit-logging APIs where you need to confirm what was removed.
    const response = await request.delete(`${BASE_URL}/products/1`);

    expect(response.status()).toBe(200);
    expect(response.ok()).toBe(true);

    const body = await response.json();

    // `isDeleted: true` is the explicit confirmation flag. This is more informative
    // than just asserting `200` alone — we verify the server acknowledged the deletion,
    // not just that it processed the request without crashing.
    expect(body.isDeleted).toBe(true);

    // `deletedOn` is a server-generated timestamp. We assert it exists and is a string.
    // We don't assert its exact value — timestamps are always unpredictable.
    expect(body.deletedOn).toBeDefined();
    expect(typeof body.deletedOn).toBe("string");
  });

  test("DUMMYJSON-007 — GET /products/0 returns 404 for a non-existent product", async ({
    request,
  }) => {
    // Negative testing: deliberately calling the API with invalid input to verify
    // the server rejects it correctly. This is as important as happy-path tests.
    //
    // The bug we are guarding against: some backend implementations return `200 {}`
    // (an empty object with a success code) instead of a proper `404 Not Found`
    // when a resource doesn't exist. This is a silent failure — a client calling
    // the API would receive a 200 and try to read fields from an empty object,
    // crashing in unexpected ways. A 404 is the correct, explicit signal.
    const response = await request.get(`${BASE_URL}/products/0`);

    // The primary assertion: the server must say "this does not exist".
    expect(response.status()).toBe(404);

    // response.ok() is false for any 4xx or 5xx status.
    // Asserting this alongside status() demonstrates both the specific code
    // and the general "failure" state — useful for explaining in interviews.
    expect(response.ok()).toBe(false);
  });
});
