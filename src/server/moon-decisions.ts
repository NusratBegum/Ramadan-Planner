// Server-only: the founder's moon decisions (table ramadan_dates, migration 016), kept in memory for a minute. Every
// server path that names a Hijri date reads them here, so the wait is bounded and a failure means "nothing decided".
import "@tanstack/react-start/server-only";
import { prisma } from "@/lib/prisma";
import { MOON_COUNTRY, type MoonDecision } from "@/lib/moon";

const TTL_MS = 60_000;
/** A paused or slow database must not hold up the prayer times. */
export const WAIT_MS = 2_000;

let known: { at: number; data: MoonDecision[] } | null = null;
let pending: Promise<void> | null = null;

const fresh = () => known !== null && Date.now() - known.at < TTL_MS;

async function refresh(): Promise<void> {
  try {
    const rows = await prisma.ramadanDates.findMany({
      where: { countryCode: MOON_COUNTRY },
      select: { hijriYear: true, startDate: true, startConfirmed: true, totalDays: true },
    });
    const data = rows.map(
      (r): MoonDecision => ({
        year: r.hijriYear,
        startISO: r.startDate.toISOString().slice(0, 10),
        startConfirmed: r.startConfirmed,
        days: r.totalDays === 29 || r.totalDays === 30 ? r.totalDays : null,
      }),
    );
    known = { at: Date.now(), data };
  } catch (error) {
    // Migration 016 not applied yet (P2021) is expected; anything else is worth a line. The last answer stays.
    if ((error as { code?: string })?.code !== "P2021") {
      console.warn("[moon] decisions not read", error instanceof Error ? error.message : error);
    }
    known = { at: Date.now(), data: known?.data ?? [] };
  }
}

export async function readMoonDecisions(): Promise<MoonDecision[]> {
  if (known && fresh()) return known.data;
  pending ??= refresh().finally(() => (pending = null));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<true>((resolve) => (timer = setTimeout(() => resolve(true), WAIT_MS)));
  // Too late: the next minute's callers do not wait again; the answer still replaces this one when it comes.
  if ((await Promise.race([pending, late])) && !fresh()) known = { at: Date.now(), data: known?.data ?? [] };
  clearTimeout(timer);
  return known?.data ?? [];
}

/** After a save: this server answers with it at once, the others within a minute. */
export function forgetMoonDecisions(): void {
  known = null;
}
