// Daily logs over a whole Ramadan, saved and read through the real server functions on an in-memory table: whatever the
// moon decides, every roza that was noted is found again under its own date.
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { userId: string; ramadanYear: number; day: number; logDate: Date } & Record<string, unknown>;
const db = vi.hoisted(() => ({ rows: [] as Row[], clock: 0 }));
vi.mock("@/lib/prisma", () => {
  type Where = { id?: string; userId?: string; ramadanYear?: number; day?: number; logDate?: Date | { gte: Date; lte: Date }; OR?: Where[] };
  const find = (w: Where): Row[] =>
    db.rows.filter(
      (r) =>
        (w.id === undefined || r.id === w.id) &&
        (w.userId === undefined || r.userId === w.userId) &&
        (w.OR === undefined || w.OR.some((o) => find(o).includes(r))) &&
        (w.ramadanYear === undefined || r.ramadanYear === w.ramadanYear) &&
        (w.day === undefined || r.day === w.day) &&
        (w.logDate === undefined ||
          (w.logDate instanceof Date ? +r.logDate === +w.logDate : r.logDate >= w.logDate.gte && r.logDate <= w.logDate.lte)),
    );
  const dailyLog = {
    findMany: async ({ where }: { where: Where }) =>
      find(where).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt)).map((r) => ({ ...r })),
    findFirst: async ({ where }: { where: Where }) => find(where).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt))[0] ?? null,
    updateManyAndReturn: async ({ where, data }: { where: Where; data: object }) =>
      find(where).map((r) => ({ ...Object.assign(r, data, { updatedAt: ++db.clock }) })),
    create: async ({ data }: { data: Row }) => {
      const taken = db.rows.some((r) => r.userId === data.userId && r.ramadanYear === data.ramadanYear && r.day === data.day);
      if (taken) throw Object.assign(new Error("unique"), { code: "P2002" });
      const r = { id: `log-${++db.clock}`, updatedAt: db.clock, ...data };
      db.rows.push(r);
      return { ...r };
    },
  };
  return { prisma: { dailyLog } };
});

import { getDailyLogImpl, listRamadanLogsImpl, saveDailyLogImpl } from "@/server/planner-impl";
import { shiftISO } from "@/lib/local-day";
import type { MoonDecision } from "@/lib/moon";
import { ramadanStatusFor } from "@/lib/ramadan-date";
import { dateOfRoza, midMonthISO, ramadanSeason } from "@/lib/ramadan-month";

const USER = "u";
const status = (iso: string, decisions: MoonDecision[]) => ramadanStatusFor("BD", iso, -1, 0, decisions);
const write = (day: number, logDate: string, reflection = logDate) =>
  saveDailyLogImpl(USER, { day, logDate, journal: { reflection, myDua: "" } });
const read = async (day: number, iso: string) => {
  const res = await getDailyLogImpl(USER, day, iso);
  return res.ok ? res.data?.journal.reflection : res.error;
};

beforeEach(() => (db.rows.length = 0));

describe("a whole Ramadan of daily logs", () => {
  const starts = [null, "2027-02-08", "2027-02-09", "2027-02-10"];
  for (const from of ["2026-12-20", "2027-02-06", "2027-02-07", "2027-02-08"])
    for (const start of starts)
      for (const days of start ? ([29, 30] as const) : [30 as const])
        it(`noted daily from ${from}, start ${start ?? "not confirmed"}, ${days} days`, async () => {
          const decided = (iso: string): MoonDecision[] =>
            !start || iso < shiftISO(start, -1)
              ? []
              : [{ year: 1448, startISO: start, startConfirmed: true, days: iso >= shiftISO(start, 28) ? days : null }];
          for (let iso = from; iso <= "2027-03-20"; iso = shiftISO(iso, 1)) {
            const day = status(iso, decided(iso)).currentDay ?? 1;
            expect(await write(day, iso)).toMatchObject({ ok: true });
            expect(await read(day, iso)).toBe(iso);
          }
          const { month } = ramadanSeason(status("2027-03-15", decided("2027-03-15")), "2027-03-15", -1);
          expect(month).toMatchObject({ startISO: start ?? "2027-02-09", days });
          const list = await listRamadanLogsImpl(USER, midMonthISO(month));
          const byDate = new Map(list.ok ? list.data.map((l) => [l.date, l.journal.reflection]) : []);
          const rozas = Array.from({ length: days }, (_, i) => dateOfRoza(month, i + 1));
          // (Someone who starts noting after an early start has nothing for the days before.)
          const noted = rozas.filter((iso) => iso >= from);
          expect(noted.map((iso) => byDate.get(iso))).toEqual(noted);
        });
});

describe("a day whose number changes after it was noted", () => {
  it("29 days confirmed on what was roza 30: the entry is still that day's, and a new save joins it", async () => {
    await write(30, "2027-03-10", "written");
    expect(await read(1, "2027-03-10")).toBe("written");
    await saveDailyLogImpl(USER, { day: 1, logDate: "2027-03-10", prayers: { fajr: true } });
    expect(db.rows).toHaveLength(1);
    expect(db.rows[0]).toMatchObject({ journalText: "written", prayers: { fajr: true } });
  });

  it("two saves at once on a day that takes over an old row keep both parts", async () => {
    for (let i = 0; i < 30; i++) await write(1, shiftISO("2026-12-20", i));
    await Promise.all([
      saveDailyLogImpl(USER, { day: 1, logDate: "2027-01-25", prayers: { fajr: true } }),
      saveDailyLogImpl(USER, { day: 1, logDate: "2027-01-25", journal: { reflection: "both", myDua: "" } }),
    ]);
    const row = db.rows.find((r) => +r.logDate === Date.parse("2027-01-25T00:00:00Z"));
    expect(row).toMatchObject({ journalText: "both", prayers: { fajr: true } });
    expect(await read(1, "2026-12-20")).toBeUndefined(); // the oldest gave way
  });

  // Two devices, or two past days filled in quickly: neither may take the other's row.
  const both = async () => {
    const saves = await Promise.all([write(1, "2027-02-09", "private"), saveDailyLogImpl(USER, { day: 2, logDate: "2027-02-10", prayers: { fajr: true } })]);
    expect(saves).toMatchObject([{ ok: true }, { ok: true }]);
    expect(await read(1, "2027-02-09")).toBe("private");
    expect(await read(2, "2027-02-10")).toBe("");
    expect(db.rows.filter((r) => +r.logDate >= Date.parse("2027-02-09"))).toHaveLength(2);
  };

  it("two dates saved at once, each taking over an old row, stay apart", async () => {
    for (let i = 0; i < 30; i++) await write(1, shiftISO("2026-12-20", i));
    await both();
  });

  it("two dates saved at once that would take the same free place stay apart", async () => {
    await write(1, "2027-01-20");
    await write(2, "2027-01-21");
    await both();
  });
});
