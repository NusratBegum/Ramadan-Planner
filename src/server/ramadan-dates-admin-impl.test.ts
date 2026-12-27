import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ADMIN = "11111111-1111-4111-8111-111111111111";
const NOBODY = "33333333-3333-4333-8333-333333333333";
const m = vi.hoisted(() => ({
  prisma: {
    ramadanDates: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn() },
    adminUser: { findUnique: vi.fn() },
  },
  getAppAuthUser: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: m.prisma }));
vi.mock("@/lib/auth/server", () => ({ getAppAuthUser: m.getAppAuthUser }));

import { getRamadanDatesImpl, saveRamadanDatesImpl } from "./ramadan-dates-admin-impl";
import { WAIT_MS, forgetMoonDecisions, readMoonDecisions } from "./moon-decisions";

const stored = (day: string, startConfirmed = true, totalDays: number | null = null) => ({
  hijriYear: 1448, startDate: new Date(`${day}T00:00:00Z`), startConfirmed, totalDays,
});
const save = (over: object = {}) =>
  saveRamadanDatesImpl(ADMIN, { year: 1448, startISO: "2027-02-10", startConfirmed: true, days: null, ...over });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-02-09T13:00:00Z")); // 7 pm on 9 February in Dhaka
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const model of Object.values(m.prisma)) for (const fn of Object.values(model)) fn.mockReset();
  m.prisma.adminUser.findUnique.mockImplementation(async ({ where }: { where: { userId: string } }) =>
    where.userId === ADMIN ? { userId: ADMIN } : null,
  );
  m.getAppAuthUser.mockResolvedValue({ id: ADMIN, clerkId: "user_x", email: null, emailVerified: false });
  forgetMoonDecisions();
});
afterEach(() => vi.useRealTimers());

describe("the founder's Ramadan dates", () => {
  it("refuses everyone but an admin before the table is touched", async () => {
    m.getAppAuthUser.mockResolvedValue({ id: NOBODY, clerkId: "user_y", email: null, emailVerified: false });
    expect(await getRamadanDatesImpl(NOBODY)).toEqual({ ok: false, error: "forbidden" });
    expect(await saveRamadanDatesImpl(NOBODY, {})).toEqual({ ok: false, error: "forbidden" });
    for (const fn of Object.values(m.prisma.ramadanDates)) expect(fn).not.toHaveBeenCalled();
  });

  it("shows the calculated date until something is stored, and says when the table is missing", async () => {
    m.prisma.ramadanDates.findUnique.mockResolvedValue(null);
    expect(await getRamadanDatesImpl(ADMIN)).toEqual({
      ok: true, data: { year: 1448, todayISO: "2027-02-09", calculatedISO: "2027-02-09", decision: null },
    });
    m.prisma.ramadanDates.findUnique.mockRejectedValue(Object.assign(new Error("no table"), { code: "P2021" }));
    expect(await getRamadanDatesImpl(ADMIN)).toEqual({ ok: false, error: "not_ready" });
  });

  it("saves a start, and this server answers with it at once", async () => {
    m.prisma.ramadanDates.findMany.mockResolvedValue([]);
    expect(await readMoonDecisions()).toEqual([]);
    m.prisma.ramadanDates.findMany.mockResolvedValue([stored("2027-02-10")]);
    expect(await save()).toMatchObject({ ok: true });
    expect(m.prisma.ramadanDates.upsert.mock.calls[0][0]).toMatchObject({
      where: { countryCode_hijriYear: { countryCode: "BD", hijriYear: 1448 } },
      update: { startDate: new Date("2027-02-10T00:00:00Z"), startConfirmed: true, totalDays: null, updatedBy: ADMIN },
    });
    expect(await readMoonDecisions()).toEqual([{ year: 1448, startISO: "2027-02-10", startConfirmed: true, days: null }]);
  });

  it("refuses dates the moon cannot give and confirmations before their evening", async () => {
    const refused = { ok: false, error: "invalid_input" };
    expect(await save({ startISO: "2027-02-11" })).toEqual(refused);
    expect(await save({ year: 1449 })).toEqual(refused);
    expect(await save({ days: 29 })).toEqual(refused); // only from the 29th on
    expect(await save({ startConfirmed: false, days: 30 })).toEqual(refused);
    vi.setSystemTime(new Date("2027-02-01T13:00:00Z"));
    expect(await save()).toEqual(refused);
    expect(await save({ startConfirmed: false })).toMatchObject({ ok: true }); // a corrected expectation
    // 8 February, evening: "not sighted" is announced, so the first fast is on the 10th.
    vi.setSystemTime(new Date("2027-02-08T13:00:00Z"));
    expect(await save({ startISO: "2027-02-10" })).toMatchObject({ ok: true });
    vi.setSystemTime(new Date("2027-03-10T13:00:00Z"));
    expect(await save({ days: 29 })).toMatchObject({ ok: true });
  });
});

describe("readMoonDecisions", () => {
  it("asks the database once a minute, and keeps the last answer when it fails", async () => {
    m.prisma.ramadanDates.findMany.mockResolvedValue([stored("2027-02-10", true, 29)]);
    const known = [{ year: 1448, startISO: "2027-02-10", startConfirmed: true, days: 29 }];
    await Promise.all([readMoonDecisions(), readMoonDecisions()]);
    expect(await readMoonDecisions()).toEqual(known);
    expect(m.prisma.ramadanDates.findMany).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(61_000);
    m.prisma.ramadanDates.findMany.mockRejectedValue(new Error("down"));
    expect(await readMoonDecisions()).toEqual(known);
    expect(m.prisma.ramadanDates.findMany).toHaveBeenCalledTimes(2);
  });

  it("nobody waits for a database that does not answer", async () => {
    m.prisma.ramadanDates.findMany.mockReturnValue(new Promise(() => {}));
    const answer = readMoonDecisions();
    await vi.advanceTimersByTimeAsync(WAIT_MS);
    expect(await answer).toEqual([]);
    expect(await readMoonDecisions()).toEqual([]); // nor does the next one
  });
});
