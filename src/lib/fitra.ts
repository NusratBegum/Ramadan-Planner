// The fitra (sadaqatul fitr) rate per person. Only the Islamic Foundation Bangladesh's own announcement for the
// current Ramadan is ever shown, with its link and date; until then the screen says it is not published and the person
// types the rate they were given. Never put a previous year's or an estimated rate here.
import { parseLocalizedNumber } from "@/lib/locale-number";

export interface AnnouncedFitra {
  hijriYear: number;
  /** Taka per person. */
  lowest: number;
  highest: number;
  /** Date of the announcement, YYYY-MM-DD. */
  announced: string;
  /** The announcement on islamicfoundation.gov.bd. */
  sourceUrl: string;
}

export const FITRA_YEAR = 1448;
/** The last day the official site was checked for the FITRA_YEAR rate while ANNOUNCED_FITRA is null. */
export const FITRA_CHECKED = "2026-12-26";
export const FITRA_NOTICES_URL = "https://islamicfoundation.gov.bd/pages/notices";
export const ANNOUNCED_FITRA: AnnouncedFitra | null = null;

/** The announced rate while it is current: a rate from an earlier year is never shown. */
export function currentFitra(todayISO: string, announced: AnnouncedFitra | null = ANNOUNCED_FITRA): AnnouncedFitra | null {
  // shortcut: compares Gregorian years, right until Ramadan crosses 1 January (2030)
  return announced?.announced.slice(0, 4) === todayISO.slice(0, 4) ? announced : null;
}

/** People x rate, or null until both are usable (whole people from 1, a rate above 0). */
export function fitraTotal(people: string, rate: string): number | null {
  const n = parseLocalizedNumber(people);
  const r = parseLocalizedNumber(rate);
  return n !== null && r !== null && Number.isInteger(n) && n > 0 && r > 0 ? n * r : null;
}
