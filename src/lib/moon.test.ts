import { describe, expect, it } from "vitest";
import { civilHijri, hijriOn, moonMonth, moonToday, ramadanOf, shiftDecisions, type MoonDecision, moonOfMonth } from "./moon";
import { ramadanStatusFor } from "./ramadan-date";
import { previousRamadan, ramadanSeason } from "./ramadan-month";

// Bangladesh: the calendar (-1) expects Ramadan 1448 on 9 February 2027 with 30 days.
const decision = (startISO: string, days: 29 | 30 | null = null, startConfirmed = true): MoonDecision[] => [
  { year: 1448, startISO, startConfirmed, days },
];
const hijri = (iso: string, ds: MoonDecision[] = [], adj = -1) => {
  const h = hijriOn(iso, adj, ds);
  return `${h.day}/${h.month}`;
};

describe("hijriOn", () => {
  it("is the civil calendar without a decision, and for a start on the expected day", () => {
    for (const iso of ["2026-12-24", "2027-02-08", "2027-02-09", "2027-03-10", "2027-03-11", "2027-08-01"]) {
      expect(hijriOn(iso, -1, [])).toEqual(civilHijri(iso, -1));
      expect(hijriOn(iso, -1, decision("2027-02-09", 30))).toEqual(civilHijri(iso, -1));
    }
  });

  it("a day early: the day before is 29 Sha'ban, and the months after follow", () => {
    const ds = decision("2027-02-08");
    expect(["2027-02-07", "2027-02-08", "2027-03-09", "2027-03-10"].map((d) => hijri(d, ds))).toEqual(["29/8", "1/9", "30/9", "1/10"]);
  });

  it("a day late: Sha'ban gets a 30th day", () => {
    const ds = decision("2027-02-10");
    expect(["2027-02-08", "2027-02-09", "2027-02-10", "2027-03-11", "2027-03-12"].map((d) => hijri(d, ds))).toEqual([
      "29/8", "30/8", "1/9", "30/9", "1/10",
    ]);
  });

  it("29 days: Eid is the day after the 29th", () => {
    const ds = decision("2027-02-09", 29);
    expect(["2027-03-09", "2027-03-10", "2027-03-11"].map((d) => hijri(d, ds))).toEqual(["29/9", "1/10", "2/10"]);
  });

  it("another year is not touched", () => {
    const ds = decision("2027-02-10", 29);
    expect(hijriOn("2028-01-29", -1, ds)).toEqual(civilHijri("2028-01-29", -1));
  });
});

it("the person's own adjustment stays on top of the decision", () => {
  const status = ramadanStatusFor("BD", "2027-02-09", -1, 1, decision("2027-02-10"));
  expect(status).toMatchObject({ phase: "ramadan", currentDay: 1, ramadanStartGregorian: "09-02-2027" });
  expect(shiftDecisions(decision("2027-02-10"), -1)[0].startISO).toBe("2027-02-11");
});

describe("moonToday", () => {
  const at = (iso: string, ds: MoonDecision[] = []) => {
    const { day, wait, expected } = moonToday(moonMonth(iso, -1, ds)!, iso);
    return [day, wait, expected];
  };

  it("waits for the start from the evening before the expected 29 Sha'ban until it is confirmed", () => {
    expect(at("2027-02-06")).toEqual([-2, null, false]);
    expect(at("2027-02-07")).toEqual([-1, "start", false]);
    expect(at("2027-02-08")).toEqual([0, "start", false]);
    expect(at("2027-02-09")).toEqual([1, "start", true]);
    expect(at("2027-02-10")).toEqual([2, "start", true]);
    // The latest possible first fast has passed: only the number could be off by one.
    expect(at("2027-02-11")).toEqual([3, null, false]);
    expect(at("2027-02-09", decision("2027-02-09"))).toEqual([1, null, false]);
    expect(at("2027-02-09", decision("2027-02-09", null, false))).toEqual([1, "start", true]);
  });

  it("waits for the end from the 29th; 30 days are never followed by a 31st", () => {
    const start = decision("2027-02-09");
    expect(at("2027-03-08", start)).toEqual([28, null, false]);
    expect(at("2027-03-09", start)).toEqual([29, "end", false]);
    expect(at("2027-03-10", start)).toEqual([30, "end", true]);
    expect(at("2027-03-11", start)).toEqual([31, null, false]);
    expect(at("2027-03-11")).toEqual([31, "end", true]); // the start was never confirmed: this may be the 30th
    expect(at("2027-03-10", decision("2027-02-09", 30))).toEqual([30, null, false]);
    expect(at("2027-03-10", decision("2027-02-09", 29))).toEqual([30, null, false]);
  });

  it("is only there around Ramadan", () => {
    expect(moonMonth("2026-12-24", -1, [])).toBeUndefined();
    expect(moonMonth("2027-04-01", -1, [])).toBeUndefined();
  });
});

describe("the status and the month built on it", () => {
  it("other countries never take Bangladesh's decision or its waiting state", () => {
    const status = ramadanStatusFor("SA", "2027-02-08", 0, 0, decision("2027-02-10"));
    expect(status).toMatchObject({ phase: "ramadan", currentDay: 1 });
    expect(status.moon).toBeUndefined();
  });

  it("after a 29-day Ramadan the month keeps its 29 days, also a year later", () => {
    const ds = decision("2027-02-10", 29);
    const eid = ramadanStatusFor("BD", "2027-03-11", -1, 0, ds);
    expect(eid).toMatchObject({ phase: "post-ramadan", currentDay: null, hijriMonth: 10, hijriDay: "1" });
    const month = { year: 1448, startISO: "2027-02-10", days: 29 };
    expect(ramadanSeason(eid, "2027-03-11", -1)).toMatchObject({ phase: "after", month });
    const next = ramadanSeason(ramadanStatusFor("BD", "2027-12-01", -1, 0, ds), "2027-12-01", -1);
    expect(next).toMatchObject({ phase: "before", month: { year: 1449 } });
    expect(previousRamadan(next.month, ds)).toEqual(month);
  });

  it("finds each year's Ramadan on the civil calendar", () => {
    for (let year = 1440; year <= 1500; year++) {
      const { startISO, days } = ramadanOf(year, -1, []);
      expect(civilHijri(startISO, -1)).toEqual({ day: 1, month: 9, year });
      expect(days).toBe(30);
    }
  });
});

it("a confirmed Ramadan says nothing about next year's, which the screens show right after Eid", () => {
  const moon = { startISO: "2027-02-10", days: 29, startConfirmed: true, endConfirmed: true };
  expect(moonOfMonth(moon, "2027-02-10")).toBe(moon);
  expect(moonOfMonth(moon, "2028-01-29")).toBeUndefined();
});

describe("Bangladesh's announced months", () => {
  const on = (iso: string, adjust = 0, ds: MoonDecision[] = []) => {
    const s = ramadanStatusFor("BD", iso, -1, adjust, ds);
    return `${s.hijriDay}/${s.hijriMonth}`;
  };

  it("counts Rajab 1448 from 11 December 2026, as the Islamic Foundation announced", () => {
    expect(on("2026-12-11")).toBe("1/7");
    expect(on("2026-12-28")).toBe("18/7");
    expect(on("2027-01-09")).toBe("30/7");
  });

  it("gives Sha'ban 30 days up to the expected Ramadan, which does not move", () => {
    expect(on("2027-01-10")).toBe("1/8");
    expect(on("2027-02-08")).toBe("30/8");
    expect(on("2027-02-09")).toBe("1/9");
    expect(ramadanStatusFor("BD", "2026-12-28", -1, 0, [])).toMatchObject({ daysUntil: 43, ramadanStartGregorian: "09-02-2027" });
  });

  it("follows a moon decision and the person's own adjustment", () => {
    const early: MoonDecision[] = [{ year: 1448, startISO: "2027-02-08", startConfirmed: true, days: null }];
    expect(on("2027-02-07", 0, early)).toBe("29/8");
    expect(on("2027-02-08", 0, early)).toBe("1/9");
    expect(on("2026-12-28", 1)).toBe("19/7");
    expect(on("2026-12-28", -1)).toBe("17/7");
  });

  it("leaves other countries and other years alone", () => {
    const s = ramadanStatusFor("IN", "2026-12-28", -1, 0, []);
    expect(`${s.hijriDay}/${s.hijriMonth}`).toBe("17/7");
    expect(on("2025-12-28")).toBe(`${civilHijri("2025-12-28", -1).day}/${civilHijri("2025-12-28", -1).month}`);
  });
});
