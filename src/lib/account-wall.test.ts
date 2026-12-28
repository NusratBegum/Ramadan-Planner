// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isRedirect } from "@tanstack/react-router";

// Outside the Start compiler createIsomorphicFn has no environment: these tests are the browser's half.
vi.mock("@tanstack/react-start", () => ({
  createIsomorphicFn: () => ({ server: () => ({ client: (fn: unknown) => fn }) }),
  getGlobalStartContext: () => undefined,
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "" }));

import { openWithoutAccount, requireAccount } from "./account-wall";
import { sitemapPaths } from "@/server/seo-files";

function sentTo(href: string, preload = false): string | null {
  try {
    requireAccount({ location: { href, pathname: href.split("?")[0] }, preload });
    return null;
  } catch (e) {
    if (!isRedirect(e)) throw e;
    return (e.options as { href: string }).href;
  }
}
const clear = (name: string) => (document.cookie = `${name}=; max-age=0; path=/`);

beforeEach(() => void vi.stubEnv("VITE_ACCOUNT_REQUIRED", "true"));
afterEach(() => {
  vi.unstubAllEnvs();
  clear("__client_uat");
  clear("rp_account_bypass");
});

it("is off unless the build turns it on", () => {
  vi.stubEnv("VITE_ACCOUNT_REQUIRED", "");
  expect(sentTo("/today")).toBeNull();
  expect(sitemapPaths()).toContain("/quran");
});

it("sends a signed-out visitor to sign-up and back, keeping the Android mark", () => {
  expect(sentTo("/quran/2?lang=en")).toBe("/sign-up?redirect_url=%2Fquran%2F2%3Flang%3Den");
  expect(sentTo("/today?app=android")).toBe("/sign-up?redirect_url=%2Ftoday%3Fapp%3Dandroid&app=android");
  expect(sentTo("/today", true)).toBeNull(); // hovering a link goes nowhere
});

it("leaves the district timetables and Support open, and lists only open pages in the sitemap", () => {
  for (const p of ["/support", "/sehri-iftar", "/sehri-iftar/", "/sehri-iftar/sylhet"]) expect(sentTo(p)).toBeNull();
  for (const p of ["/supporters", "/sehri-iftar/a/b", "/timetable", "/settings/account"]) expect(sentTo(p)).not.toBeNull();
  expect(sitemapPaths()).toEqual(expect.arrayContaining(["/", "/support", "/sehri-iftar/dhaka"]));
  expect(sitemapPaths()).not.toContain("/quran");
});

it("lets in someone signed in, and everyone for a while when the account service is down", () => {
  document.cookie = "__client_uat=0; path=/";
  expect(sentTo("/today")).not.toBeNull();
  document.cookie = "__client_uat=1767000000; path=/";
  expect(sentTo("/today")).toBeNull();
  clear("__client_uat");
  openWithoutAccount();
  expect(sentTo("/today")).toBeNull();
});
