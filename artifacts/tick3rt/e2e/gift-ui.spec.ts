import { test, expect } from "@playwright/test";
test("gift personalization and review remain usable without payment", async ({page}, info) => {
 await page.route("https://api.tick3t.club/**", route => route.fulfill({status:401,contentType:"application/json",body:"{}"}));
 await page.goto("/marketplace/gift-cards-vouchers");
 await expect(page.getByRole("heading",{name:"Give an experience."})).toBeVisible();
 await expect(page.getByRole("button",{name:"Review gift"})).toBeDisabled();
 await page.getByRole("button",{name:"Celebrate",exact:true}).click();
 await page.getByLabel("Amount (USD)").fill("50");
 await page.getByLabel("Recipient email").fill("recipient@example.test");
 await page.getByRole("button",{name:"Review gift"}).click();
 await expect(page.getByRole("heading",{name:"Review your gift"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Pay securely"})).toBeDisabled();
 await page.screenshot({path:info.outputPath("gift-review.png"),fullPage:true});
 await page.getByRole("button",{name:"My gift cards",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Your gift card wallet"})).toBeVisible();
 await page.screenshot({path:info.outputPath("gift-wallet.png"),fullPage:true});
});
