import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: ["**/screenshots/capture.ts"],
  reporter: [["list"]],
  timeout: 120_000,
  use: { baseURL: "http://127.0.0.1:3211" },
  webServer: {
    command: "npm run build && npm run start -- -p 3211",
    url: "http://127.0.0.1:3211",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: "tablet", use: { ...devices["iPad (gen 7) landscape"], browserName: "chromium" } },
    { name: "phone", use: { ...devices["iPhone 13"], browserName: "chromium" } },
  ],
});
