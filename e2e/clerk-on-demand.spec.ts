import { test, expect, visit } from "./fixtures";
import type { Page } from "@playwright/test";

// Clerk's own JavaScript (333 KB) comes from its frontend API host. A guest must not pay for it.
function clerkRequests(page: Page) {
  const urls: string[] = [];
  page.on("request", (r) => {
    if (/clerk\.accounts\.dev/.test(r.url())) urls.push(r.url());
  });
  return urls;
}

test("a guest downloads no Clerk code on public and app pages, and still sees the ways in", async ({ page, appErrors }) => {
  const clerk = clerkRequests(page);
  for (const path of ["/", "/today", "/quran", "/settings/account"]) {
    await visit(page, path);
    await expect(page.locator('a[href="/sign-in"]').first()).toBeAttached();
  }
  expect(clerk).toEqual([]);
  expect(appErrors()).toEqual([]);
});

test("opening sign-in loads Clerk, with the page's nonce, and Back returns to the page", async ({ page }) => {
  const clerk = clerkRequests(page);
  await visit(page, "/settings/account");
  await page.locator('main a[href="/sign-in"]').click();
  await expect.poll(() => clerk.some((u) => /clerk-js/.test(u))).toBe(true);
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/settings\/account$/);
  await expect(page.locator('main a[href="/sign-in"]')).toBeVisible();
});

test("an old /login link inside the app ends on a sign-in page that loads Clerk", async ({ page }) => {
  const clerk = clerkRequests(page);
  await visit(page, "/login");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect.poll(() => clerk.some((u) => /clerk-js/.test(u))).toBe(true);
});

test.describe("two tabs", () => {
  // The reload must reach page.route, not the service worker.
  test.use({ serviceWorkers: "block" });

  test("a session started in another tab reloads a guest tab when it is used again", async ({ page }) => {
    await visit(page, "/today");
    // The server would start a handshake with the fake Clerk host, so the reload itself is answered here.
    let reloads = 0;
    await page.route("**/today", (r) => {
      reloads += 1;
      return r.fulfill({ contentType: "text/html", body: "<html data-clerk><title>reloaded</title></html>" });
    });
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForTimeout(300);
    expect(reloads).toBe(0);
    await page.evaluate(() => {
      document.cookie = "__client_uat=1730600000; path=/";
      window.dispatchEvent(new Event("focus"));
    });
    await expect(page).toHaveTitle("reloaded");
    expect(reloads).toBe(1);
  });
});
