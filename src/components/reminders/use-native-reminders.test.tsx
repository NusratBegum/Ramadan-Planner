// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReminderRuleDTO } from "@/actions/planner";

const auth = vi.hoisted(() => ({ value: {} as object }));
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => auth.value }));
const t = vi.hoisted(() => (key: string) => key);
vi.mock("@/i18n/use-intl", () => ({ useTranslations: () => t }));
const list = vi.hoisted(() => vi.fn());
vi.mock("@/actions/planner", () => ({ listReminderRulesAction: list }));
const guest = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock("@/lib/guest-reminders", () => ({ useGuestReminderRules: () => guest }));
vi.mock("@/hooks/use-shell-day", () => ({ shellUrls: (day = "today") => ({ today: `/api/timings?date=${day}` }) }));
const cache = vi.hoisted(() => ({ fetchCached: vi.fn(), peekCached: vi.fn() }));
vi.mock("@/lib/data-cache", () => ({ ...cache, useCached: () => ({}) }));
const native = vi.hoisted(() => ({
  hasNativeReminders: vi.fn(),
  nativePermission: vi.fn(),
  refreshNativePermission: vi.fn(),
  replaceNativeReminders: vi.fn(),
  requestNativePermission: vi.fn(),
  PERMISSION_EVENT: "rp-notification-permission",
}));
vi.mock("@/lib/native-reminders", () => native);

import { useNativeReminders } from "./use-native-reminders";

const rule: ReminderRuleDTO = { id: "r", type: "tahajjud", label: "Wake up", offsetMinutes: 0, channels: ["push"], enabled: true };
const times = { prayerTimes: { sehri: "04:57", iftar: "17:58", fajr: "05:02", dhuhr: "12:14", asr: "16:18", maghrib: "17:58", isha: "19:12" } };
const guestAuth = { user: null, isGuest: true, loading: false };
const memberAuth = { user: { id: "u1" }, isGuest: false, loading: false };
const Probe = () => (useNativeReminders(), null);
const settle = () => act(() => new Promise((r) => setTimeout(r, 30)));

beforeEach(() => {
  vi.resetAllMocks();
  native.hasNativeReminders.mockReturnValue(true);
  native.nativePermission.mockReturnValue("granted");
  native.refreshNativePermission.mockResolvedValue("granted");
  native.replaceNativeReminders.mockResolvedValue(undefined);
  cache.fetchCached.mockResolvedValue(times);
  guest.data = [rule];
  auth.value = guestAuth;
});
afterEach(() => {
  cleanup();
  document.cookie = "__client_uat=0";
});

it("does nothing on the website", async () => {
  native.hasNativeReminders.mockReturnValue(false);
  render(<Probe />);
  await settle();
  expect(cache.fetchCached).not.toHaveBeenCalled();
  expect(native.replaceNativeReminders).not.toHaveBeenCalled();
});

it("signed in: the account's rules, read again after a change", async () => {
  auth.value = memberAuth;
  guest.data = [];
  list.mockResolvedValue({ ok: true, data: [rule] });
  render(<Probe />);
  await waitFor(() => expect(native.replaceNativeReminders).toHaveBeenCalled());
  const first = native.replaceNativeReminders.mock.lastCall![0];
  expect(first.length).toBeGreaterThanOrEqual(6);
  expect(first[0]).toMatchObject({ title: "Wake up", body: "localNotificationBody" });

  list.mockResolvedValue({ ok: true, data: [{ ...rule, enabled: false }] });
  act(() => void window.dispatchEvent(new Event("rp-tracker-updated")));
  await waitFor(() => expect(native.replaceNativeReminders).toHaveBeenLastCalledWith([]));
});

it("signed in but the rules cannot be read: the phone keeps its list", async () => {
  auth.value = memberAuth;
  list.mockRejectedValue(new Error("offline"));
  render(<Probe />);
  await settle();
  expect(native.replaceNativeReminders).not.toHaveBeenCalled();
});

it("a saved page that says guest while a session exists does not clear the list", async () => {
  document.cookie = "__client_uat=1790000000";
  guest.data = [];
  render(<Probe />);
  await settle();
  expect(native.replaceNativeReminders).not.toHaveBeenCalled();
});

it("offline: uses the days on the device, and with none keeps the old list", async () => {
  cache.fetchCached.mockRejectedValue(new Error("offline"));
  const { unmount } = render(<Probe />);
  await settle();
  expect(native.replaceNativeReminders).not.toHaveBeenCalled();
  unmount();
  cache.peekCached.mockReturnValue(times);
  render(<Probe />);
  await waitFor(() => expect(native.replaceNativeReminders).toHaveBeenCalled());
});
