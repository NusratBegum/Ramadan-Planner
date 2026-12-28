// The moon decides when Ramadan starts and ends. Until the founder confirms a sighting (/admin/ramadan), the app counts
// with the civil Hijri calendar and says that the dates are expected; a stored decision then moves every roza at once.
// Pure: the server reads the decisions (src/lib/moon-decisions.ts) and sends them along with the Ramadan status.
import { shiftISO } from "@/lib/local-day";

/** The country whose sightings the founder enters. The others keep their calculated calendar. */
export const MOON_COUNTRY = "BD";

export interface MoonDecision {
  /** Hijri year. */
  year: number;
  /** Roza 1 (YYYY-MM-DD). */
  startISO: string;
  /** False: a corrected expected date, still waiting for the moon. */
  startConfirmed: boolean;
  /** Null until the end is confirmed. */
  days: 29 | 30 | null;
}

/** The Ramadan near a date, and what is confirmed about it. */
export interface MoonMonth {
  startISO: string;
  days: number;
  startConfirmed: boolean;
  endConfirmed: boolean;
}

const DAY_MS = 86_400_000;

/** Whole days from `fromISO` to `toISO`. */
export const daysBetween = (fromISO: string, toISO: string): number =>
  Math.round((Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) / DAY_MS);

const CIVIL_HIJRI = new Intl.DateTimeFormat("en-u-ca-islamic-civil-nu-latn", {
  timeZone: "UTC",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

export interface HijriDay {
  day: number;
  month: number;
  year: number;
}

/** The civil Hijri date of a calendar date, moved by `shift` days. */
export function civilHijri(dateISO: string, shift: number): HijriDay {
  const parts = CIVIL_HIJRI.formatToParts(Date.parse(`${dateISO}T12:00:00Z`) + shift * DAY_MS);
  const value = (type: string) => Number.parseInt(parts.find((p) => p.type === type)?.value ?? "", 10);
  return { day: value("day"), month: value("month"), year: value("year") };
}

/** The decisions as a person sees them who moved their Hijri date by `adjust` days. */
export const shiftDecisions = (decisions: readonly MoonDecision[], adjust: number): MoonDecision[] =>
  decisions.map((d) => ({ ...d, startISO: shiftISO(d.startISO, -adjust) }));

/** Ramadan of a Hijri year: as decided, else the civil calendar's (always 30 days) moved by the place's offset. */
export function ramadanOf(year: number, adjustment: number, decisions: readonly MoonDecision[]): { startISO: string; days: number } {
  const decided = decisions.find((d) => d.year === year);
  if (decided) return { startISO: decided.startISO, days: decided.days ?? 30 };
  // 1 Ramadan 1448 is 8 February 2027 on the civil calendar; a Hijri year has 354.367 days on average.
  let startISO = shiftISO("2027-02-08", Math.round((year - 1448) * 354.367) - 3 - adjustment);
  while (civilHijri(startISO, adjustment).month !== 9) startISO = shiftISO(startISO, 1);
  return { startISO, days: 30 };
}

/** The Ramadan being fasted, else the next one. */
export function currentRamadan(dateISO: string, adjustment: number, decisions: readonly MoonDecision[]): { year: number; startISO: string; days: number } {
  let { year } = civilHijri(dateISO, adjustment);
  if (daysBetween(ramadanOf(year, adjustment, decisions).startISO, dateISO) >= ramadanOf(year, adjustment, decisions).days) year += 1;
  return { year, ...ramadanOf(year, adjustment, decisions) };
}

/** The Hijri date: the civil calendar moved by `adjustment`, following that year's decision from Sha'ban on. */
export function hijriOn(dateISO: string, adjustment: number, decisions: readonly MoonDecision[]): HijriDay {
  const civil = civilHijri(dateISO, adjustment);
  if (!decisions.some((d) => d.year === civil.year)) return civil;
  const { startISO, days } = ramadanOf(civil.year, adjustment, decisions);
  const roza = daysBetween(startISO, dateISO) + 1;
  if (roza >= 1 && roza <= days) return { day: roza, month: 9, year: civil.year };
  const calendar = ramadanOf(civil.year, adjustment, []);
  // The months after count from the day Eid fell on.
  if (roza > days) return civilHijri(dateISO, adjustment + daysBetween(shiftISO(startISO, days), shiftISO(calendar.startISO, 30)));
  // Before a later start, the calendar's roza 1 is a 30th of Sha'ban; before an earlier one, Sha'ban ends on its 29th.
  if (civil.month === 9) return { day: 30, month: 8, year: civil.year };
  return roza > -29 ? civilHijri(dateISO, adjustment + Math.max(0, daysBetween(startISO, calendar.startISO))) : civil;
}

/**
 * Hijri months whose first day the Islamic Foundation Bangladesh has announced, oldest first. The calendar can be a day
 * off a sighting; add a month here when it is. Ramadan itself is decided at /admin/ramadan, never here.
 */
const BD_ANNOUNCED_MONTHS: readonly { month: number; startISO: string }[] = [
  // Rajab 1448: https://www.kalbela.com/religion/359793
  { month: 7, startISO: "2026-12-11" },
];

/**
 * Bangladesh's Hijri date: `hijriOn`, but counted from the announced first day in an announced month and, until Ramadan,
 * in the one after it (as if the announced month has 30 days). `adjustment` includes the person's own `hijriAdjust`.
 */
export function bdHijriOn(dateISO: string, adjustment: number, hijriAdjust: number, decisions: readonly MoonDecision[]): HijriDay {
  const base = hijriOn(dateISO, adjustment, decisions);
  if (base.month >= 9) return base;
  for (const { month, startISO } of [...BD_ANNOUNCED_MONTHS].reverse()) {
    const day = daysBetween(shiftISO(startISO, -hijriAdjust), dateISO) + 1;
    if (day < 1 || day > 60) continue;
    return day <= 30 ? { ...base, month, day } : { ...base, month: month + 1, day: day - 30 };
  }
  return base;
}

/** The Ramadan of `dateISO`'s year from a month before it until its Eid days, else undefined. */
export function moonMonth(dateISO: string, adjustment: number, decisions: readonly MoonDecision[]): MoonMonth | undefined {
  const { year } = civilHijri(dateISO, adjustment);
  const month = ramadanOf(year, adjustment, decisions);
  const roza = daysBetween(month.startISO, dateISO) + 1;
  if (roza < -30 || roza > month.days + 3) return undefined;
  const decided = decisions.find((d) => d.year === year);
  return { ...month, startConfirmed: decided?.startConfirmed ?? false, endConfirmed: decided?.days != null };
}

/** What is confirmed about the month that starts on `startISO`: just after Eid the screens already show next year's. */
export const moonOfMonth = (moon: MoonMonth | undefined, startISO: string | undefined) => (moon?.startISO === startISO ? moon : undefined);

export interface MoonToday {
  /** The date's roza counted from the start: 0 or less before it, more than the month's days after it. */
  day: number;
  /** What still depends on a sighting today. */
  wait: "start" | "end" | null;
  /** Today's Hijri date itself is only expected. */
  expected: boolean;
}

/** What may be said as fact on `dateISO`. A start is waited for up to the latest day it can fall on (expected + 1). */
export function moonToday(moon: MoonMonth, dateISO: string): MoonToday {
  const day = daysBetween(moon.startISO, dateISO) + 1;
  if (!moon.startConfirmed && day >= -1 && day <= 2) return { day, wait: "start", expected: day >= 1 };
  // After 30 days it is Eid without a sighting, if the start was right.
  if (!moon.endConfirmed && day >= 29 && day <= (moon.startConfirmed ? 30 : 31)) return { day, wait: "end", expected: day >= 30 };
  return { day, wait: null, expected: false };
}
