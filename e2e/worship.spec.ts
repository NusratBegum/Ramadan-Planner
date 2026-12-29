import fs from "node:fs";
import { FEATURES } from "../src/config/features";
import { test, expect, visit } from "./fixtures";

// Reader extras, the dua page and the tasbih ring. The ayahs here are placeholders, never Quran text.
test.use({ appLocale: "en", timezoneId: "Asia/Dhaka", viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"] });

const clipboard = () => navigator.clipboard.readText();

test("reader: copies an ayah with its reference, remembers the text size, repeats, changes speed and sleeps", async ({ page }) => {
  await page.addInitScript(() => {
    // The real media element and its events, without fetching an audio file.
    const w = window as Window & { audios?: HTMLMediaElement[] };
    w.audios = [];
    window.Audio = new Proxy(window.Audio, { construct: (Audio) => new Audio() });
    let playing = false;
    Object.defineProperty(HTMLMediaElement.prototype, "paused", { get: () => !playing });
    HTMLMediaElement.prototype.play = async function () {
      playing = true;
      w.audios!.push(this);
      this.dispatchEvent(new Event("play"));
    };
    HTMLMediaElement.prototype.pause = function () {
      playing = false;
      this.dispatchEvent(new Event("pause"));
    };
  });
  const clip = { reciter: "R", url: "data:,", originalUrl: "data:," };
  const ayahs = [1, 2].map((n) => ({
    ayahNo: n, textArabic: `test arabic ${n}`, textArabicClean: "", textEnglish: `sample ${n}`, textBengali: `নমুনা ${n}`, audio: { "1": clip },
  }));
  await page.route(/\/api\/quran\?surah=1(&text=1)?$/, (route) => route.fulfill({ json: {
    surahNo: 1, nameArabic: "س", nameArabicLong: "س", nameEnglish: "Al-Faatiha", nameTranslation: "Test", nameBengali: "নাম",
    revelationPlace: "Mecca", totalAyah: 2, audio: {}, ayahs,
  } }));
  await page.route(/audioReciter=/, (route) => route.fulfill({ json: { 1: clip, 2: clip } }));
  await page.route(/\/api\/quran\?reciters=true$/, (route) => route.fulfill({ json: [{ id: 1, name: "R" }] }));
  await visit(page, "/quran/1");

  const arabic = page.locator("#ayah-1 [lang=ar]");
  const text = await arabic.innerText();
  await page.getByRole("button", { name: "Ayah 1: copy or share" }).click();
  await page.getByRole("menuitem", { name: "Copy" }).click();
  await expect(page.getByText("Copied")).toBeVisible();
  const copied = await page.evaluate(clipboard);
  expect(copied).toContain(text.trim());
  expect(copied).toContain("1:1");
  expect(copied).toContain("/quran/1#ayah-1");

  const size = () => arabic.evaluate((el) => getComputedStyle(el).fontSize);
  await page.getByRole("button", { name: "Text size and listening settings" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Very large" }).click();
  await sheet.getByRole("button", { name: "1.25×" }).click();
  await sheet.getByRole("button", { name: "3 times" }).click();
  await page.keyboard.press("Escape");
  await expect.poll(size).toBe("42px");

  const bar = page.locator("[data-quran-audio-bar]");
  const end = () => page.evaluate(() => (window as Window & { audios?: HTMLMediaElement[] }).audios!.at(-1)!.dispatchEvent(new Event("ended")));
  await bar.getByRole("button", { name: "Listen to recitation" }).click();
  await expect(bar.getByText(/^Ayah 1 /)).toBeVisible();
  expect(await page.evaluate(() => (window as Window & { audios?: HTMLMediaElement[] }).audios!.at(-1)!.playbackRate)).toBe(1.25);
  await end();
  await end();
  await expect(bar.getByText(/^Ayah 1 /)).toBeVisible();
  await end();
  await expect(bar.getByText(/^Ayah 2 /)).toBeVisible();

  await page.clock.install();
  await bar.getByRole("button", { name: "Listening settings" }).click();
  await sheet.getByRole("button", { name: "15 min" }).click();
  await page.keyboard.press("Escape");
  await expect(bar.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.fastForward("15:01");
  await expect(bar.getByRole("button", { name: "Listen to recitation" })).toBeVisible();

  await page.reload();
  await expect.poll(size).toBe("42px");
});

test("duas: search, star, and copy with the source", async ({ page }) => {
  await visit(page, "/duas");
  await page.getByRole("button", { name: "Laylatul Qadr dua: copy" }).click();
  await expect(page.getByText("Copied")).toBeVisible();
  expect(await page.evaluate(clipboard)).toContain("Tirmidhi 3513");
  await page.getByRole("button", { name: "Dua for iftar: add to favourites" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "1 dua" })).toBeVisible();
  await expect(page.getByTestId("dua-iftar")).toBeVisible();
  await expect(page.getByTestId("dua-qadr")).toHaveCount(0);
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search duas" }).fill("3513");
  await expect(page.getByTestId("dua-qadr")).toBeVisible();
  await expect(page.getByTestId("dua-iftar")).toHaveCount(0);
});

test("tasbih: the ring fills by keyboard and tap, and the count survives a reload and a reset", async ({ page }) => {
  await visit(page, "/tasbih");
  const counter = page.getByTestId("tasbih-counter");
  const filled = page.locator("[data-filled=true]");
  await counter.focus();
  await page.keyboard.press("Space");
  await counter.click();
  await expect(filled).toHaveCount(2);
  await page.reload();
  await expect(filled).toHaveCount(2);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(filled).toHaveCount(0);
  await page.getByRole("button", { name: "Undo reset" }).click();
  await expect(filled).toHaveCount(2);
});

test("duas and tasbih are two tabs of one page", async ({ page }) => {
  await visit(page, "/duas");
  const tabs = page.getByRole("navigation", { name: "Duas & Tasbihs" });
  await tabs.getByRole("link", { name: "Tasbih" }).click();
  await expect(page).toHaveURL(/\/tasbih$/);
  await expect(page.getByTestId("tasbih-counter")).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Tasbih" })).toHaveAttribute("aria-current", "page");
});

test("the old /ask address opens the Quran, whose search also finds ayahs by meaning", async ({ page }) => {
  await page.route(/\/api\/quran\?q=/, (r) => r.fulfill({ json: { total: 0, results: [] } }));
  await page.route("**/functions/v1/peace-api", (r) =>
    r.fulfill({ json: { matches: [{ id: "q:2:153", kind: "quran", reference: "Al-Baqarah 2:153", arabic: null, english: "TEST AYAH", bengali: null }] } }),
  );
  await visit(page, "/ask");
  await expect(page).toHaveURL(/\/quran$/);
  await page.getByRole("main").getByRole("searchbox").fill("staying patient");
  await page.getByRole("button", { name: "Search by meaning" }).click();
  await expect(page.getByTestId("meaning-results").getByRole("link")).toHaveAttribute("href", "/quran/2#ayah-153");
});

test("the Quran duas waiting for approval are not in the browser files while their flag is off", () => {
  test.skip(FEATURES.quranDuas || !fs.existsSync(".output/public/assets"), "the flag is on, or there is no Node build here");
  const texts: { ayahs: { bengali: string }[] }[] = JSON.parse(fs.readFileSync("src/lib/quran-duas.json", "utf8"));
  const files = fs.readdirSync(".output/public/assets").filter((f) => f.endsWith(".js"));
  expect(files.length).toBeGreaterThan(0);
  const shipped = files.filter((f) => {
    const js = fs.readFileSync(`.output/public/assets/${f}`, "utf8");
    return texts.some((d) => js.includes(d.ayahs[0].bengali));
  });
  expect(shipped).toEqual([]);
});
