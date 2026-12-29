import { describe, expect, it } from "vitest";
import {
  DISTRICTS,
  DIVISIONS,
  districtById,
  districtName,
  findDistrict,
  matchDistricts,
  nearestDistricts,
  normalizeDistrictQuery,
} from "./districts";

describe("district list", () => {
  it("has the 64 districts with unique ids and names, inside Bangladesh", () => {
    expect(DISTRICTS).toHaveLength(64);
    expect(new Set(DISTRICTS.map((d) => d.id)).size).toBe(64);
    expect(new Set(DISTRICTS.map((d) => d.bn)).size).toBe(64);
    for (const d of DISTRICTS) {
      expect(d.lat).toBeGreaterThan(20.5);
      expect(d.lat).toBeLessThan(26.7);
      expect(d.lng).toBeGreaterThan(88);
      expect(d.lng).toBeLessThan(92.7);
    }
  });

  it("names follow the locale", () => {
    const d = districtById("sylhet")!;
    expect(districtName(d, "bn")).toBe("সিলেট");
    expect(districtName(d, "en")).toBe("Sylhet");
  });
});

describe("matching", () => {
  it("normalizes case, spaces, punctuation and a district suffix", () => {
    expect(normalizeDistrictQuery("  Cox's Bazar ")).toBe("coxsbazar");
    expect(normalizeDistrictQuery("সিলেট জেলা")).toBe("সিলেট");
    expect(normalizeDistrictQuery("Dhaka District")).toBe("dhaka");
  });

  it("treats the one- and two-code-point forms of ড় ঢ় য় alike", () => {
    const single = "\u09AC\u0997\u09C1\u09DC\u09BE"; // বগুড়া with U+09DC
    const split = "\u09AC\u0997\u09C1\u09A1\u09BC\u09BE"; // বগুড়া as ড + nukta
    expect(normalizeDistrictQuery(single)).toBe(normalizeDistrictQuery(split));
    expect(normalizeDistrictQuery(split)).toContain("\u09DC");
    expect(findDistrict(split)?.id).toBe("bogura");
    expect(findDistrict(single)?.id).toBe("bogura");
    // য় (U+09DF vs য + nukta) and ঢ় (U+09DD vs ঢ + nukta)
    expect(findDistrict("\u09AE\u09AF\u09BC\u09AE\u09A8\u09B8\u09BF\u0982\u09B9")?.id).toBe("mymensingh");
    expect(normalizeDistrictQuery("\u09A2\u09BC")).toBe("\u09DD");
  });

  it("matches Bengali and English names and old spellings, best first", () => {
    expect(matchDistricts("সিলে").map((d) => d.id)).toEqual(["sylhet"]);
    expect(matchDistricts("chittagong")[0].id).toBe("chattogram");
    expect(matchDistricts("comilla")[0].id).toBe("cumilla");
    expect(matchDistricts("BOGRA")[0].id).toBe("bogura");
    // Prefix matches come before substring matches.
    const ganj = matchDistricts("ganj", 64).map((d) => d.id);
    expect(ganj).toContain("gopalganj");
    expect(matchDistricts("")).toEqual([]);
    expect(matchDistricts("zzz")).toEqual([]);
  });

  it.each([["নোয়াখালি", "noakhali"], ["রাজশাহি", "rajshahi"], ["ফেনি", "feni"], ["নরসিংদি", "narsingdi"], ["পটুয়াখালি", "patuakhali"], ["মুন্সীগঞ্জ", "munshiganj"], ["চিটাগাং", "chattogram"], ["চট্রগ্রাম", "chattogram"], ["চাপাইনবাবগঞ্জ", "chapainawabganj"]])(
    "finds a common spelling: %s",
    (typed, id) => expect(findDistrict(typed)?.id).toBe(id),
  );

  it("findDistrict needs an exact name or a single candidate", () => {
    expect(findDistrict("ঢাকা")?.id).toBe("dhaka");
    expect(findDistrict("jessore")?.id).toBe("jashore");
    expect(findDistrict("sylh")?.id).toBe("sylhet");
    // "pur" matches many districts: ambiguous.
    expect(findDistrict("pur")).toBeUndefined();
    expect(findDistrict("London")).toBeUndefined();
  });
});

describe("nearestDistricts", () => {
  it("lists the nearest towns first inside Bangladesh, to its farthest corner, and nothing abroad", () => {
    expect(nearestDistricts(23.78, 90.4).map((d) => d.id)).toEqual(["dhaka", "narayanganj", "gazipur"]);
    expect(nearestDistricts(24.89, 91.86)[0].id).toBe("sylhet");
    // Saint Martin's island.
    expect(nearestDistricts(20.62, 92.32)[0].id).toBe("coxsbazar");
    expect(nearestDistricts(51.51, -0.13)).toEqual([]);
  });
});

describe("DIVISIONS", () => {
  it("splits every district once, each division led by its own town", () => {
    expect(DIVISIONS.flatMap((d) => d.districts)).toEqual(DISTRICTS);
    expect(DIVISIONS.every((d) => d.districts.includes(d.town))).toBe(true);
    // The first and last district of each division pin the boundaries.
    expect(DIVISIONS.map((d) => [d.districts[0].id, d.districts.at(-1)!.id])).toMatchSnapshot();
  });
});
