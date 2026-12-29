import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/ttl-cache", () => ({ cachedFetch: vi.fn(async () => ({ ok: false, status: 503 })) }));

import { buildCalendarEventsFromRules } from "./calendar";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const iftars = (days: number) =>
  buildCalendarEventsFromRules({
    secret: "s",
    timezone: "Asia/Dhaka",
    latitude: 23.8103,
    longitude: 90.4125,
    locationLabel: "Dhaka",
    rules: [{ id: "r", type: "iftar", label: "", offsetMinutes: 0 }],
    days,
  });

it.each(["2027-01-05", "2027-01-12", "2027-01-20", "2027-01-31", "2026-12-20"])(
  "has an event on every one of the 45 days from %s, also when a whole month lies between",
  async (today) => {
    vi.setSystemTime(new Date(`${today}T06:00:00Z`));
    const days = (await iftars(45)).map((e) => e.start.toISOString().slice(0, 10));
    const expected = Array.from({ length: 45 }, (_, i) =>
      new Date(Date.parse(`${today}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
    );
    expect(days).toEqual(expected);
  },
);
