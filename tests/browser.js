import { chromium } from "playwright";
import { sandbox } from "./db.js";
import { seed } from "../server/seed.js";
import assert from "node:assert/strict";
const db = await sandbox();
let browser;
try {
  await seed();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const field = (label) => page.getByLabel(label, { exact: true });
  await page.goto(db.url);
  await page.getByText("Applies coupon before payment").click();
  await page.getByRole("combobox", { name: "Status" }).selectOption("Resolved");
  await field("Owner").fill("Kai");
  await button("Save changes").click();
  await page.locator("dialog").waitFor({ state: "detached" });
  await page.reload();
  await field("Search tests").fill("Kai");
  await page.getByText("Applies coupon before payment").click();
  await button("Log run").click();
  await field("Run ID").fill("3852");
  await button("Save run").click();
  await page.getByRole("alert").waitFor();
  await field("Run ID").fill("3853");
  await button("Save run").click();
  await page.locator("dialog").waitFor({ state: "detached" });
  await page.reload();
  await page.getByText("Applies coupon before payment").click();
  assert.equal(
    await page.getByRole("combobox", { name: "Status" }).inputValue(),
    "Investigating",
  );
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Add test").click();
  await field("Suite").fill("Demo");
  await field("Test name").fill("Restores draft");
  await field("Run ID").fill("100");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add test" })
    .click();
  await page.getByText("Restores draft").waitFor();
  await button("Run history").click();
  await field("Search tests").fill("Restores draft");
  await page.getByText("#100").waitFor();
  console.log("Chrome and MongoDB workflow passed");
} finally {
  await browser?.close();
  await db.close();
}
