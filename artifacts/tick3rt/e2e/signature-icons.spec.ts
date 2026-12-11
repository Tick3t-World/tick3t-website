import { test, expect } from "@playwright/test";

test("signature icons render on public pages", async ({ page }, info) => {
  await page.route("https://api.tick3t.club/**", route => route.fulfill({ status: 401, contentType: "application/json", body: "{}" }));
  await page.goto("/developers");
  for (const name of ["stage-spotlight", "express-scan"]) {
    const icon = page.locator("svg.lucide-" + name).first();
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute("viewBox", "0 0 24 24");
  }
  await page.screenshot({ path: info.outputPath("developer-signature-icons.png") });
  await page.goto("/marketplace/gift-cards-vouchers");
  const gift = page.locator("svg.lucide-gift-pass").first();
  await expect(gift).toBeVisible();
  await expect(gift).toHaveAttribute("viewBox", "0 0 24 24");
  await expect(page.getByRole("heading", { name: "Give an experience." })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("gift-signature-icons.png") });
});
