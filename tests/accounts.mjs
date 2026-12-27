import { chromium, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
const browser = await chromium.launch({ channel: "chrome" });
const baseURL = "http://127.0.0.1:5183";
const user = "test_" + randomBytes(8).toString("hex");
const password = randomBytes(18).toString("hex");
try {
  const a = await browser.newPage({ baseURL }),
    b = await browser.newPage({ baseURL });
  async function login(p, create) {
    await p.goto("/profile");
    await p.getByLabel("Username").fill(user);
    await p.getByLabel("Password").fill(password);
    await p
      .getByRole("button", { name: create ? "Create account" : "Sign in" })
      .click();
    await p.getByText("@" + user).waitFor({ timeout: 10000 });
  }
  await login(a, true);
  await login(b, false);
  await b.getByRole("link", { name: "My List" }).click();
  await a.goto("/movie/550");
  await a.locator('.hero [aria-label="My List"]').click();
  await expect(b.locator("article strong")).toHaveText("Fight Club", {
    timeout: 12000,
  });
  await a
    .context()
    .route("https://yandex.com/**", (r) => r.fulfill({ body: "Search tab" }));
  const tab = a.waitForEvent("popup");
  await a.locator(".hero .watch").click();
  const popup = await tab;
  await popup.waitForLoadState();
  const url = new URL(popup.url());
  expect(url.origin).toBe("https://yandex.com");
  expect(url.searchParams.get("text")).toContain("Fight Club 1999");
  await popup.close();
  await b.locator('article [aria-label="Watched"]').click();
  await a.locator('nav a[href="/profile"]').click();
  await a.waitForURL("**/profile", { timeout: 5000 });
  await a.getByText("@" + user).waitFor({ timeout: 5000 });
  await expect(a.locator("article strong")).toHaveText("Fight Club", {
    timeout: 10000,
  });
  await a.getByRole("button", { name: "Sign out" }).click();
  await a.getByLabel("Username").waitFor();
  await expect(a.locator("article")).toHaveCount(0);
  await b.getByRole("link", { name: "Profile" }).click();
  await expect(b.locator("article strong")).toHaveText("Fight Club");
  await b.getByRole("button", { name: "Sign out" }).click();
  await b.getByLabel("Username").waitFor();
  console.log(
    "Registration, login, two-way sync, sign-out isolation and Yandex popup passed",
  );
} finally {
  await browser.close();
}
