// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { WithIntl } from "@/components/prayer/test-utils";
import type { MoonMonth } from "@/lib/moon";
import { MoonNotice } from "./moon-notice";

const moon: MoonMonth = { startISO: "2027-02-09", days: 30, startConfirmed: false, endConfirmed: false };
const show = (todayISO: string, over: Partial<MoonMonth> = {}, locale: "bn" | "en" = "en") =>
  render(<WithIntl locale={locale}><MoonNotice moon={{ ...moon, ...over }} todayISO={todayISO} /></WithIntl>);
afterEach(cleanup);

it("says that the start is only expected, until it is confirmed", () => {
  show("2027-02-08");
  expect(screen.getByTestId("moon-notice")).toHaveTextContent("The first fast is expected on 9 February.");
  cleanup();
  show("2027-02-08", {}, "bn");
  expect(screen.getByTestId("moon-notice")).toHaveTextContent("প্রথম রোজা ৯ ফেব্রুয়ারি হতে পারে।");
  cleanup();
  show("2027-02-08", { startConfirmed: true });
  expect(screen.queryByTestId("moon-notice")).toBeNull();
});

it("names both possible Eid days on the 29th and 30th", () => {
  for (const day of ["2027-03-09", "2027-03-10"]) {
    show(day, { startConfirmed: true });
    expect(screen.getByTestId("moon-notice")).toHaveTextContent("Eid is expected on 10 March or 11 March");
    cleanup();
  }
  show("2027-03-10", { startConfirmed: true, endConfirmed: true });
  expect(screen.queryByTestId("moon-notice")).toBeNull();
});
