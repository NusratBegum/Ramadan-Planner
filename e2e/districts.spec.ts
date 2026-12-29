import { test, expect, visit } from "./fixtures";

// The public district timetables: server-rendered official rows, search tags, and the share picture.
test.describe("district timetables", () => {
  test.use({ viewport: { width: 390, height: 844 }, appLocale: "bn" });

  test("the index links to all 64 districts and a district opens", async ({ page, appErrors }) => {
    await page.goto("/sehri-iftar", { waitUntil: "load" });
    await expect(page.locator('main a[href^="/sehri-iftar/"]')).toHaveCount(64);
    await page.getByRole("link", { name: "সিলেট", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/সিলেট জেলার সেহরি ও ইফতারের সময়সূচি ২০২৭/);
    expect(appErrors()).toEqual([]);
  });

  test("a district is found by its Bengali, English or older name", async ({ page }) => {
    await page.goto("/sehri-iftar", { waitUntil: "networkidle" });
    const search = page.getByRole("searchbox", { name: "জেলার নাম লিখুন" });
    const links = page.locator('main a[href^="/sehri-iftar/"]');
    for (const [typed, id] of [["সিলে", "sylhet"], ["sylh", "sylhet"], ["Comilla", "cumilla"]]) {
      await search.fill(typed);
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute("href", `/sehri-iftar/${id}`);
    }
    await search.fill("atlantis");
    await expect(links).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "এই নামে কোনো জেলা নেই" })).toBeVisible();
    await search.fill("");
    await expect(links).toHaveCount(64);
  });

  test("a shared district link has its own title, description and picture", async ({ request }) => {
    const html = await (await request.get("/sehri-iftar/sylhet")).text();
    const tag = (p: string) => new RegExp(`<meta[^>]*property="${p}"[^>]*content="([^"]*)"`).exec(html)?.[1] ?? "";
    expect(tag("og:title")).toContain("সিলেট");
    expect(tag("og:description")).toContain("সিলেট");
    // Absolute addresses are only written when the server knows its own (SITE_URL).
    if (tag("og:url")) expect(new URL(tag("og:image")).pathname).toBe("/og/sylhet.jpg");
    const picture = await request.get("/og/sylhet.jpg");
    expect(picture.headers()["content-type"]).toBe("image/jpeg");
  });

  test("the server's HTML has the official times and structured data", async ({ request }) => {
    const html = await (await request.get("/sehri-iftar/sylhet")).text();
    expect(html).toContain("৫:১১");
    expect(html).toContain("ইসলামিক ফাউন্ডেশন বাংলাদেশ, ১৪৪৮ হিজরির সরকারি সময়সূচি");
    expect(html).toContain("BreadcrumbList");
    expect((await request.get("/sehri-iftar/atlantis")).status()).toBe(404);
  });

  test("the share button makes a picture; using the district stores it", async ({ page }) => {
    await page.goto("/sehri-iftar/sylhet", { waitUntil: "load" });
    // No file sharing in this browser: the picture downloads.
    // A click before React attaches its handlers is lost.
    await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => Object.keys(b).some((k) => k.startsWith("__reactProps"))));
    await page.evaluate(() => Object.defineProperty(navigator, "canShare", { value: () => false, configurable: true }));
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("share-card").click()]);
    expect(download.suggestedFilename()).toBe("sehri-iftar.png");
    await page.getByRole("link", { name: /অ্যাপে সিলেট জেলা/ }).click();
    await expect(page).toHaveURL(/\/today/);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("rp_location")!).districtId)).toBe("sylhet");
  });
});

test.describe("a district page opened abroad", () => {
  test.use({ appLocale: undefined, extraHTTPHeaders: { "x-vercel-ip-country": "GB" } });

  test("using the district in the app opens Today in Bengali", async ({ page }) => {
    await visit(page, "/sehri-iftar/sylhet");
    await page.getByRole("link", { name: "Use Sylhet in the app" }).click();
    await expect(page).toHaveURL(/\/today/);
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  });
});

test.describe("homepage without JavaScript", () => {
  test.use({ javaScriptEnabled: false, appLocale: "bn" });

  test("the server's HTML already shows Dhaka's times", async ({ page }) => {
    await page.goto("/");
    const text = await page.locator("main").innerText();
    expect(text).not.toContain("আজকের সময় আনা হচ্ছে");
    expect(text).toContain("ঢাকা");
  });
});
