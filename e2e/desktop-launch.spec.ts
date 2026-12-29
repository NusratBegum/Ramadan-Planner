import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// The Mac desktop app starts on native/www/index.html#<site> (src-tauri/src/lib.rs).
const LAUNCH = "http://launch.test/index.html#http://site.test/";

test("Mac launch page: opens the site, and says there is no connection when the site does not answer", async ({ page }) => {
  let siteUp = false;
  let tries = 0;
  await page.route("http://launch.test/**", (r) =>
    r.fulfill({ contentType: "text/html", body: readFileSync("native/www/index.html", "utf8") }));
  await page.route("http://site.test/**", (r) => {
    tries++;
    // 204: the browser stays on the page it has, as WebKit does after a failed load.
    return r.fulfill(siteUp ? { contentType: "text/html", body: "<h1>site</h1>" } : { status: 204 });
  });
  await page.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false }));
  await page.goto(LAUNCH, { waitUntil: "commit" });
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  expect(tries).toBe(1);
  siteUp = true;
  await retry.click();
  await expect(page.getByRole("heading", { name: "site" })).toBeVisible();
});
