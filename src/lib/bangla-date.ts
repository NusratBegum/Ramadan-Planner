import { toBengaliDigits } from "@/lib/prayer-phase";

// Bangladesh's revised Bangla calendar (Bangla Academy, in use since October 2019): Boishakh to Ashwin have 31 days,
// Falgun 29 (30 in a Gregorian leap year), the rest 30. Falgun holds 29 February, so every month always starts on the
// same Gregorian date. West Bengal's calendar can differ by a day.
// [Bangla month, day it starts], by the Gregorian month it starts in (January first).
const STARTS = [
  ["মাঘ", 15],
  ["ফাল্গুন", 14],
  ["চৈত্র", 15],
  ["বৈশাখ", 14],
  ["জ্যৈষ্ঠ", 15],
  ["আষাঢ়", 15],
  ["শ্রাবণ", 16],
  ["ভাদ্র", 16],
  ["আশ্বিন", 16],
  ["কার্তিক", 17],
  ["অগ্রহায়ণ", 16],
  ["পৌষ", 16],
] as const;

/** "2026-12-28" → "১৩ পৌষ ১৪৩৩". */
export function banglaDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const started = d >= STARTS[m - 1][1];
  const [name, start] = STARTS[started ? m - 1 : (m + 10) % 12];
  // Before the start day the month began in the previous Gregorian month (day 0 of this one is its last day).
  const day = started ? d - start + 1 : new Date(Date.UTC(y, m - 1, 0)).getUTCDate() - start + 1 + d;
  const year = m > 4 || (m === 4 && started) ? y - 593 : y - 594;
  return toBengaliDigits(`${day} ${name} ${year}`);
}
