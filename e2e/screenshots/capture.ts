import { test } from "@playwright/test";

const only = process.env.SHOTS?.split(",").map((s) => s.trim()).filter(Boolean);

const surfaces: [string, string][] = [
  ["home", "/"],
  ["aboutme", "/aboutme"],
  ["projects", "/projects"],
  ["blog", "/blog"],
  ["writing-samples", "/writing-samples"],
];

for (const [name, path] of surfaces) {
  if (only && !only.includes(name)) continue;
  test(`capture ${name}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `pr-screenshots/kimberly-garmoe-web-${name}-${testInfo.project.name}.png`,
      fullPage: true,
    });
  });
}
