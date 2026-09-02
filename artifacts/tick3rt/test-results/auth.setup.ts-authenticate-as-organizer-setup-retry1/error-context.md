# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.setup.ts >> authenticate as organizer
- Location: e2e/auth.setup.ts:15:1

# Error details

```
Error: Could not create organiser test session: 400
```

# Test source

```ts
  1  | import { test as setup } from "@playwright/test";
  2  | import path from "path";
  3  | import { fileURLToPath } from "url";
  4  | 
  5  | const __filename = fileURLToPath(import.meta.url);
  6  | const __dirname = path.dirname(__filename);
  7  | 
  8  | const AUTH_FILE = path.join(__dirname, "auth-state.json");
  9  | const API_BASE_URL = "http://localhost:80";
  10 | const organizerCredentials = {
  11 |   email: "test-organizer@example.com",
  12 |   password: "password123",
  13 | };
  14 | 
  15 | setup("authenticate as organizer", async ({ page }) => {
  16 |   let response = await page.request.post(`${API_BASE_URL}/api/auth/sign-in`, {
  17 |     data: organizerCredentials,
  18 |   });
  19 |   if (response.status() === 401) {
  20 |     response = await page.request.post(`${API_BASE_URL}/api/auth/sign-up`, {
  21 |       data: {
  22 |         ...organizerCredentials,
  23 |         displayName: "Test Organizer",
  24 |         role: "organizer",
  25 |       },
  26 |     });
  27 |   }
  28 |   if (!response.ok()) {
> 29 |     throw new Error(`Could not create organiser test session: ${response.status()}`);
     |           ^ Error: Could not create organiser test session: 400
  30 |   }
  31 |   const organizer = await response.json();
  32 | 
  33 |   await page.goto("/");
  34 |   await page.evaluate(
  35 |     ({ user }) => {
  36 |       localStorage.setItem("tick3t.mock-auth.user", JSON.stringify(user));
  37 |     },
  38 |     { user: organizer },
  39 |   );
  40 | 
  41 |   await page.context().storageState({ path: AUTH_FILE });
  42 | });
  43 | 
```