import { defineConfig } from "@playwright/test";
export default defineConfig({
 testDir: ".", testMatch: ["gift-ui.spec.ts", "signature-icons.spec.ts"],
 use: { baseURL: "http://localhost:24122", screenshot: "only-on-failure" },
 webServer: { command: "pnpm run dev", port: 24122, timeout: 60000, env: { PORT: "24122", BASE_PATH: "/" } },
 projects: [{name:"desktop",use:{viewport:{width:1440,height:900}}},{name:"mobile",use:{viewport:{width:390,height:844}}}]
});
