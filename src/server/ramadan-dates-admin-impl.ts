// Server-only: the founder's moon decisions for Bangladesh (/admin/ramadan). Admin rights are checked on every call.
import "@tanstack/react-start/server-only";
import {
  canConfirmEnd,
  saveRamadanDatesSchema,
  startChoices,
  startKnownFrom,
  type RamadanDatesDTO,
  type RamadanDatesResult,
} from "@/actions/ramadan-dates-admin-schemas";
import { getHijriOffsetForLocation } from "@/lib/hijri-offsets";
import { MOON_COUNTRY, calendarHijri, ramadanOf, type MoonDecision } from "@/lib/moon";
import { todayISOInZone } from "@/lib/prayer-phase";
import { prisma } from "@/lib/prisma";
import { BD_TIME_ZONE } from "@/lib/user-location";
import { requireAdmin } from "@/server/admin-users-impl";
import { forgetMoonDecisions } from "@/server/moon-decisions";

/** This Hijri year's Ramadan: also in the weeks after it, so that a late decision can still be entered. */
function calculated(): Omit<RamadanDatesDTO, "decision"> {
  const todayISO = todayISOInZone(new Date(), BD_TIME_ZONE);
  const offset = getHijriOffsetForLocation(MOON_COUNTRY);
  const { year } = calendarHijri(todayISO, offset);
  return { year, todayISO, calculatedISO: ramadanOf(year, offset, []).startISO };
}

function failed(error: unknown): RamadanDatesResult {
  console.error("[ramadan-dates]", error instanceof Error ? error.message : error);
  // P2021: the table is not there (migration 016 not applied yet).
  return { ok: false, error: (error as { code?: string })?.code === "P2021" ? "not_ready" : "failed" };
}

export async function getRamadanDatesImpl(userId: string): Promise<RamadanDatesResult> {
  const admin = await requireAdmin(userId);
  if (!admin.ok) return admin;
  const base = calculated();
  try {
    // Not through the cache: the screen shows what is stored.
    const row = await prisma.ramadanDates.findUnique({
      where: { countryCode_hijriYear: { countryCode: MOON_COUNTRY, hijriYear: base.year } },
    });
    const decision: MoonDecision | null = row && {
      year: base.year,
      startISO: row.startDate.toISOString().slice(0, 10),
      startConfirmed: row.startConfirmed,
      days: row.totalDays === 29 || row.totalDays === 30 ? row.totalDays : null,
    };
    return { ok: true, data: { ...base, decision } };
  } catch (error) {
    return failed(error);
  }
}

export async function saveRamadanDatesImpl(userId: string, input: unknown): Promise<RamadanDatesResult> {
  const admin = await requireAdmin(userId);
  if (!admin.ok) return admin;

  const base = calculated();
  const parsed = saveRamadanDatesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const { year, startISO, startConfirmed, days } = parsed.data;
  const allowed =
    year === base.year &&
    startChoices(base.calculatedISO).includes(startISO) &&
    (!startConfirmed || base.todayISO >= startKnownFrom(startISO, base.calculatedISO)) &&
    (days === null || canConfirmEnd(startISO, base.todayISO));
  if (!allowed) return { ok: false, error: "invalid_input" };

  const key = { countryCode: MOON_COUNTRY, hijriYear: year };
  const data = { startDate: new Date(`${startISO}T00:00:00Z`), startConfirmed, totalDays: days, updatedBy: admin.data.userId };
  try {
    await prisma.ramadanDates.upsert({ where: { countryCode_hijriYear: key }, create: { ...key, ...data }, update: data });
  } catch (error) {
    return failed(error);
  }
  forgetMoonDecisions();
  return { ok: true, data: { ...base, decision: { year, startISO, startConfirmed, days } } };
}
