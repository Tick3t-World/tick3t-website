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

 test("authenticated My gifts opens the live Vault gift section", async ({page}) => {
  const user={id:"test-gift-user",email:"buyer@example.test",emailVerifiedAt:"2026-01-01T00:00:00Z",role:{role:"user"},profile:{displayName:"Gift buyer"}};
  const token="test."+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".test";
  await page.route("**/api/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const data=path==="/api/auth/web/refresh"?{accessToken:token}:path==="/api/users/me"?user:path==="/api/gifts/wallet"?{received:[{id:"real-gift",currency:"USD",originalMinor:2500,balanceMinor:2500,design:"Signature",entries:[]}],sent:[]}:path==="/api/gifts/unclaimed"?{gifts:[]}:path==="/api/merchants/catalogue"?{products:[],hasMore:false}:null;
    await route.fulfill({status:data?200:404,contentType:"application/json",body:JSON.stringify(data??{})});
  });
  await page.goto("/marketplace/gift-cards-vouchers");
  await page.getByRole("button",{name:"My gifts",exact:true}).click();
  await expect(page).toHaveURL(/\/vault\?section=gifts$/);
  await expect(page.getByRole("heading",{name:"Vault · My gifts"})).toBeVisible();
  await expect(page.getByText("USD 25.00",{exact:true})).toBeVisible();
  await expect(page.getByText("GC-9F2A-7K")).toHaveCount(0);
 });
