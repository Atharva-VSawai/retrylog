// Render the production bundle with deterministic seed data. No database writes.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { fixtures } from "../server/seed.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 },
  });
  const items = fixtures().map((t, i) => ({ ...t, _id: String(i), __v: 0 }));
  await page.route("http://retrylog.test/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/checks") return route.fulfill({ json: items });
    if (path === "/" || /^\/assets\/[\w.-]+$/.test(path))
      return route.fulfill({
        path: "dist" + (path === "/" ? "/index.html" : path),
      });
    return route.abort();
  });
  await page.goto("http://retrylog.test/");
  const coupon = page.getByRole("button", { name: /Applies coupon/ });
  await coupon.waitFor({ timeout: 6000 });
  assert.match(await coupon.innerText(), /42%/);
  await page.screenshot({ path: "docs/monitor.png", fullPage: true });
  await coupon.click();
  await page.getByRole("combobox", { name: "Status" }).selectOption("Resolved");
  await page
    .getByRole("combobox", { name: "Status" })
    .selectOption("Investigating");
  await page.screenshot({ path: "docs/review.png" });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "docs/mobile.png" });
  await page.getByLabel("Search tests").fill("network loss");
  assert.equal(await page.locator(".test").count(), 1);
  await page.getByRole("button", { name: "Run history" }).click();
  assert.equal(await page.locator(".test").count(), 96);
  console.log("Seeded React checks passed");
} finally {
  await browser.close();
}
