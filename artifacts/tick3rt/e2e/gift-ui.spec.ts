import { test, expect } from "@playwright/test";
test("gift personalization and review remain usable without payment", async ({page}, info) => {
 await page.route("https://api.tick3t.club/**", route => route.fulfill({status:401,contentType:"application/json",body:"{}"}));
 await page.goto("/marketplace/gift-cards-vouchers");
 await expect(page.getByRole("heading",{name:"Give an experience."})).toBeVisible();
 await expect(page.getByRole("button",{name:"Explore",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Send gift",exact:true}).click();
 await expect(page.getByRole("button",{name:"Review gift"})).toBeDisabled();
 await page.getByRole("button",{name:"Celebrate",exact:true}).click();
 await page.getByLabel("Recipient email").fill("recipient@example.test");
 for (const amount of ["0.99", "1000.01", "1.001"]) {
   await page.getByLabel("Amount (USD)").fill(amount);
   await expect(page.getByRole("button",{name:"Review gift"})).toBeDisabled();
 }
 for (const amount of ["1", "1000", "50"]) {
   await page.getByLabel("Amount (USD)").fill(amount);
   await expect(page.getByRole("button",{name:"Review gift"})).toBeEnabled();
 }
 await page.getByRole("button",{name:"Schedule delivery",exact:true}).click();
 await expect(page.getByRole("button",{name:"Review gift"})).toBeDisabled();
 await page.getByRole("button",{name:"Send now",exact:true}).click();
 await page.getByRole("button",{name:"Review gift"}).click();
 await expect(page.getByRole("heading",{name:"Review your gift"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Pay securely"})).toBeDisabled();
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:info.outputPath("gift-review-viewport.png")});
 await page.screenshot({path:info.outputPath("gift-review.png"),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByRole("button",{name:"My gifts",exact:true}).click();
 await expect(page).toHaveURL(/\/(auth|vault)(\?|$)/);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:info.outputPath("gift-wallet-viewport.png")});
 await page.screenshot({path:info.outputPath("gift-wallet.png"),fullPage:true});
});
