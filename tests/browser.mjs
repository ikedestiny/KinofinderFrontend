import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    baseURL: "http://127.0.0.1:5183",
  });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("/api/"))
      console.log(r.status(), r.url());
  });
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  await page.goto("/");
  await page.locator(".hero").waitFor();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "mobile.png" });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.locator('.hero [aria-label="My List"]').click();
  await click("Where to watch →");
  await page.getByText(/Where to watch ·/).waitFor();
  await click("My List");
  await page.reload();
  await page.locator("article").first().waitFor();
  console.log("mobile, details, watchlist passed");
  await click("Preferences");
  await click("Action");
  await page.getByLabel("Release year").fill("2019");
  await page.getByLabel("Actor name").fill("Tom Hanks");
  await click("Find actor");
  await page
    .getByText(/Tom Hanks ·/)
    .first()
    .waitFor();
  await click("Save preferences");
  await click("Preferences");
  await expect(page.getByLabel("Release year")).toHaveValue("2019");
  await click("Reset");
  await click("Save preferences");
  await page
    .getByLabel("Describe a movie")
    .fill("Korean thriller under two hours");
  await click("Find movies");
  await page.getByText(/120 min max/).waitFor();
  await page.getByLabel("Search type").selectOption("tv");
  await page.getByLabel("Search", { exact: true }).fill("Breaking Bad");
  await page.getByLabel("Submit search").click();
  await page.locator("article strong").first().waitFor();
  console.log("preferences, prompt, TV passed");
  await click("Movie Night");
  for (let i = 0; i < 10; i++) await click("Watch →");
  const invite = await page.getByLabel("Invitation").inputValue();
  await page.goto("/");
  await page.goto(invite);
  for (let i = 0; i < 10; i++) await click("Watch →");
  await page.getByText("You both picked").waitFor();
  expect(errors).toEqual([]);
  console.log("Movie Night passed");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/catalog?*", (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.goto("/");
  await page.getByText("Retry").first().waitFor();
  await page.unrouteAll();
  await page.getByText("Retry").first().click();
  await page.locator(".hero").waitFor();
  await page.reload();
  await page.locator(".hero").waitFor();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "desktop.png" });
  await page.getByLabel("Search type").selectOption("person");
  await page.getByLabel("Search", { exact: true }).fill("Tom Hanks");
  await page.getByLabel("Submit search").click();
  await page.locator(".grid a").first().click();
  await page.locator("article").first().waitFor();
  expect(errors).toEqual([]);
  console.log("Retry, desktop, people and credits passed");
} finally {
  await browser.close();
}
