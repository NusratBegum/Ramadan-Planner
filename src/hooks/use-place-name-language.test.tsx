// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ locale: "en" }));
vi.mock("@/i18n/use-intl", () => ({ useLocale: () => m.locale }));
vi.mock("@/lib/place-seed", () => ({ usePlaceSeed: () => null }));

import { locationFromCity, readStoredLocation, writeStoredLocation } from "@/lib/user-location";
import { usePlaceNameLanguage } from "./use-place-name-language";

const NAMES = { bn: "ব্যাংকক", en: "Bangkok" };
const place = { id: 1609350, country_code: "TH", latitude: 13.75398, longitude: 100.50144, timezone: "Asia/Bangkok" };
/** As the live API answers: a search matches names of its own language only, a lookup by id translates. */
const api = vi.fn(async (input: string) => {
  const url = new URL(input);
  const name = NAMES[url.searchParams.get("language") as "bn" | "en"];
  if (url.pathname.endsWith("/get")) return Response.json({ ...place, name });
  const namesake = { ...place, id: 1970024, name, latitude: -7.0969, longitude: 112.5128 };
  return Response.json(url.searchParams.get("name") === name ? { results: [namesake, { ...place, name }] } : {});
});

beforeEach(() => {
  localStorage.clear();
  api.mockClear();
  vi.stubGlobal("fetch", api);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  ["bn", "en"],
  ["en", "bn"],
] as const)("a city saved in %s is renamed when the UI is in %s, and nothing else changes", async (from, to) => {
  m.locale = to;
  const saved = { ...locationFromCity({ ...place, name: NAMES[from] })!, adjust: { fajr: 2 } };
  writeStoredLocation(saved);
  const before = readStoredLocation();
  renderHook(() => usePlaceNameLanguage());
  await waitFor(() => expect(readStoredLocation()).toEqual({ ...before, label: NAMES[to] }));
  expect(api).toHaveBeenLastCalledWith(expect.stringContaining("id=1609350"));
  expect(api).toHaveBeenCalledTimes(2);
});

it("offline, the saved name stays", async () => {
  m.locale = "en";
  api.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  writeStoredLocation(locationFromCity({ ...place, name: NAMES.bn })!);
  renderHook(() => usePlaceNameLanguage());
  await waitFor(() => expect(api).toHaveBeenCalledTimes(1));
  expect(readStoredLocation()?.label).toBe(NAMES.bn);
});
