// Types and schema shared by the Ramadan dates server functions and their admin screen (client-safe).
import { z } from "zod";
import { shiftISO } from "@/lib/local-day";
import type { MoonDecision } from "@/lib/moon";

export interface RamadanDatesDTO {
  /** The Ramadan of the current Hijri year in Bangladesh. */
  year: number;
  /** Today in Dhaka (YYYY-MM-DD). */
  todayISO: string;
  /** Roza 1 by the calendar. */
  calculatedISO: string;
  /** What is stored; null while the calculated date stands. */
  decision: MoonDecision | null;
}

export type RamadanDatesResult = { ok: true; data: RamadanDatesDTO } | { ok: false; error: string };

export const saveRamadanDatesSchema = z
  .strictObject({
    year: z.number().int().min(1400).max(1600),
    startISO: z.iso.date(),
    startConfirmed: z.boolean(),
    days: z.union([z.literal(29), z.literal(30)]).nullable(),
  })
  .refine((d) => d.days === null || d.startConfirmed);
export type SaveRamadanDatesInput = z.infer<typeof saveRamadanDatesSchema>;

/** The moon can move the calculated start by a day either way. */
export const startChoices = (calculatedISO: string): string[] => [-1, 0, 1].map((d) => shiftISO(calculatedISO, d));

/**
 * The day whose evening settles a start: the one before it, not earlier. "Not sighted" on the evening before the
 * calculated date already settles the day after it.
 */
export const startKnownFrom = (startISO: string, calculatedISO: string): string =>
  shiftISO(startISO < calculatedISO ? startISO : calculatedISO, -1);

/** And again on the evening of the 29th. */
export const canConfirmEnd = (startISO: string, todayISO: string): boolean => todayISO >= shiftISO(startISO, 28);
