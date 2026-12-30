// Duas and dhikr for every day on /duas: hadiths from HadeethEnc.com, word for word (scripts/build-hadith.ts). Shown only when
// FEATURES.dailyDuas is on: a scholar has to approve them first.
import type { Hadith } from "./hadith";
import texts from "./daily-duas.json";

export const DAILY_DUAS: readonly Hadith[] = texts as Hadith[];
