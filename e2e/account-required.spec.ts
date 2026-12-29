import { test, expect, visit } from "./fixtures";

// VITE_ACCOUNT_REQUIRED is a BUILD-TIME flag, off in CI. To run these: build with it set to "true", then
//   npx playwright test e2e/account-required.spec.ts
test.beforeEach(async ({ request }) => {
  const res = await request.get("/today", { maxRedirects: 0 });
  test.skip(res.status() === 200, "build has VITE_ACCOUNT_REQUIRED off");
});

test("the app asks for an account; the site, the district timetables and Support do not", async ({ page }) => {
  for (const path of ["/today", "/quran/2", "/plan", "/timetable", "/welcome", "/settings/account"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(`/sign-up?redirect_url=${encodeURIComponent(path)}`);
  }
  for (const path of ["/", "/features", "/pricing", "/contact", "/privacy", "/terms", "/support", "/sehri-iftar", "/sehri-iftar/sylhet"]) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(path);
  }
});

test("a link inside the app shell leads to sign-up too", async ({ page }) => {
  await visit(page, "/sehri-iftar/sylhet");
  await page.locator('a[href="/quran"]:visible').first().click();
  await expect(page).toHaveURL("/sign-up?redirect_url=%2Fquran");
});

test("when the account service is down, a guest gets in and keeps their records", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rp_plan_tasks", '[{"id":"a","title":"Charity","isDone":false,"dueDate":null,"sortOrder":0}]'));
  await page.goto("/today");
  await page.getByTestId("clerk-unavailable").getByRole("link").click();
  await expect(page).toHaveURL("/today");
  expect(await page.evaluate(() => localStorage.getItem("rp_plan_tasks"))).toContain("Charity");
  await page.goto("/quran");
  await expect(page).toHaveURL("/quran");
});
