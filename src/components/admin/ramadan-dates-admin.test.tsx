// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WithIntl } from "@/components/prayer/test-utils";

const a = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }));
vi.mock("@/actions/ramadan-dates-admin", () => ({ getRamadanDatesAction: a.get, saveRamadanDatesAction: a.save }));
vi.mock("@/components/admin/announcements-admin-page", () => ({ AdminGate: () => null }));

import { RamadanDatesAdmin } from "./ramadan-dates-admin";

const data = { year: 1448, todayISO: "2027-02-08", calculatedISO: "2027-02-09", decision: null };
const show = () => render(<WithIntl locale="en"><RamadanDatesAdmin /></WithIntl>);
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("shows what everyone will see before saving, and saves it", async () => {
  a.get.mockResolvedValue({ ok: true, data });
  a.save.mockImplementation(async (input) => ({ ok: true, data: { ...data, decision: input } }));
  show();
  fireEvent.click(await screen.findByRole("radio", { name: "Confirmed: the committee has announced it" }));
  expect(screen.getByTestId("ramadan-preview")).toHaveTextContent("the first fast is on 9 February. Eid is expected on 10 March or 11 March.");
  // Another date needs its own confirmation ("not sighted" on this evening settles it too).
  fireEvent.click(screen.getByRole("radio", { name: "10 February" }));
  expect(screen.getByRole("radio", { name: /Confirmed/ })).not.toBeChecked();
  expect(screen.getByTestId("ramadan-preview")).toHaveTextContent("expected on 10 February, not confirmed");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Saved");
  expect(a.save).toHaveBeenCalledWith({ year: 1448, startISO: "2027-02-10", startConfirmed: false, days: null });
});

it("says when the table does not exist yet", async () => {
  a.get.mockResolvedValue({ ok: false, error: "not_ready" });
  show();
  expect(await screen.findByRole("alert")).toHaveTextContent("migration 016");
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
});
