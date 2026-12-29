import { afterEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getCookie: vi.fn(), setCookie: vi.fn(), getRequestHeader: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getCookie: m.getCookie, setCookie: m.setCookie, getRequestHeader: m.getRequestHeader }));

import { districtById } from "./districts";
import { placeCookieValue } from "./place-cookie";
import { defaultLocation, locationFromCity, locationFromDistrict, type StoredLocation } from "./user-location";
import { getUserLocale, localeCookieOptions, negotiateLocale, parseLocale, setUserLocale } from "./locale";

afterEach(() => vi.unstubAllEnvs());

describe("locale cookie", () => {
  it("is Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await setUserLocale("en");
    expect(m.setCookie).toHaveBeenLastCalledWith("NEXT_LOCALE", "en", {
      path: "/",
      maxAge: 31_536_000,
      sameSite: "lax",
      secure: true,
    });
  });

  it("is not Secure in development (plain http dev server)", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(localeCookieOptions().secure).toBe(false);
  });

  it("unknown values fall back to bn", () => {
    expect(parseLocale("xx")).toBe("bn");
    expect(parseLocale("en")).toBe("en");
  });
});

describe("locale without a picked language", () => {
  const request = (cookies: Record<string, string>, country?: string) => {
    m.getCookie.mockImplementation((name: string) => cookies[name]);
    m.getRequestHeader.mockImplementation((name: string) => (name === "accept-language" ? "bn-BD,en;q=0.8" : country));
    return getUserLocale();
  };
  const place = (loc: StoredLocation | null) => ({ rp_place: placeCookieValue(loc, 0, "12h")! });
  const sylhet = locationFromDistrict(districtById("sylhet")!);
  const london = locationFromCity({ name: "London", country_code: "GB", latitude: 51.5, longitude: -0.12, timezone: "Europe/London" });

  it("Bangladesh is Bengali, everywhere else and unknown is English, whatever the browser's language", () => {
    expect(negotiateLocale("en-US,en;q=0.9", "BD")).toBe("bn");
    expect(negotiateLocale("bn-BD", "GB")).toBe("en");
    expect(negotiateLocale("th-TH", "TH")).toBe("en");
    expect(negotiateLocale("bn-BD", null)).toBe("en");
  });
  it("a crawler (no Accept-Language) gets the bare URL's language, Bengali", () => {
    expect(negotiateLocale(undefined, "US")).toBe("bn");
  });
  it("the place the visitor set wins over the country they connect from", async () => {
    expect(await request(place(sylhet), "GB")).toBe("bn");
    expect(await request(place(london), "BD")).toBe("en");
  });
  it("skipping the place (Dhaka by default) says nothing about the language", async () => {
    expect(await request(place(defaultLocation()), "GB")).toBe("en");
  });
  it("a picked language wins over the place and the country", async () => {
    expect(await request({ ...place(sylhet), NEXT_LOCALE: "en" }, "BD")).toBe("en");
    expect(await request({ ...place(london), NEXT_LOCALE: "bn" }, "GB")).toBe("bn");
  });
});
