import { describe, expect, it } from "vitest";
import { banglaDate } from "./bangla-date";

describe("banglaDate (Bangladesh's revised calendar)", () => {
  it.each([
    ["2026-12-28", "১৩ পৌষ ১৪৩৩"],
    ["2027-02-21", "৮ ফাল্গুন ১৪৩৩"], // Language Day
    ["2027-03-26", "১২ চৈত্র ১৪৩৩"], // Independence Day
    ["2026-12-16", "১ পৌষ ১৪৩৩"], // Victory Day
    ["2027-01-01", "১৭ পৌষ ১৪৩৩"], // the month crosses the Gregorian year
    ["2027-01-14", "৩০ পৌষ ১৪৩৩"],
    ["2027-04-13", "৩০ চৈত্র ১৪৩৩"],
    ["2027-04-14", "১ বৈশাখ ১৪৩৪"], // Bangla new year
    ["2026-10-16", "৩১ আশ্বিন ১৪৩৩"],
    ["2027-03-14", "২৯ ফাল্গুন ১৪৩৩"],
    ["2028-02-29", "১৬ ফাল্গুন ১৪৩৪"],
    ["2028-03-14", "৩০ ফাল্গুন ১৪৩৪"], // leap year
    ["2028-03-15", "১ চৈত্র ১৪৩৪"],
  ])("%s is %s", (iso, label) => {
    expect(banglaDate(iso)).toBe(label);
  });
});
