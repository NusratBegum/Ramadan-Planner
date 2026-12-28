// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WithIntl } from "@/components/prayer/test-utils";
import { localTodayISO } from "@/lib/local-day";
import { TasbihContent } from "./tasbih-content";

// The tabs link to /duas; these tests need no router.
vi.mock("@/components/shared/link", () => ({ Link: (props: ComponentProps<"a">) => <a {...props} /> }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function setTarget(value: string) {
  fireEvent.change(screen.getByLabelText("নিজের লক্ষ্য দিন"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "লক্ষ্য ঠিক করুন" }));
}

describe("tasbih custom target", () => {
  it("is a tab of the duas and tasbih page", () => {
    render(<WithIntl><TasbihContent /></WithIntl>);
    expect(screen.getByRole("heading", { level: 1, name: "দোয়া ও তাসবিহ" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "তাসবিহ" })).toHaveAttribute("aria-current", "page");
  });

  it("accepts either digit set", () => {
    render(<WithIntl><TasbihContent /></WithIntl>);
    setTarget("৫০");
    expect(screen.getByText(/^লক্ষ্য: ৫০ ·/)).toBeInTheDocument();
    setTarget("70");
    expect(screen.getByText(/^লক্ষ্য: ৭০ ·/)).toBeInTheDocument();
  });

  it("rejects a target below one (0.5 would floor to 0 and auto count would never stop)", () => {
    render(<WithIntl><TasbihContent /></WithIntl>);
    for (const bad of ["০.৫", "0.5", "0", "-3"]) {
      setTarget(bad);
      expect(screen.getByText(/^লক্ষ্য: ৩৩ ·/)).toBeInTheDocument();
      // And says why, on the field itself.
      expect(screen.getByRole("alert")).toHaveTextContent("১ বা তার বেশি");
      expect(screen.getByLabelText("নিজের লক্ষ্য দিন")).toHaveAccessibleDescription(/১ বা তার বেশি/);
    }
    setTarget("৫");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("tasbih counter", () => {
  const tap = (n: number) => {
    for (let i = 0; i < n; i += 1) fireEvent.click(screen.getByTestId("tasbih-counter"));
  };
  const stored = () => JSON.parse(localStorage.getItem(`rp_tasbih_state_v1_${localTodayISO()}`)!);

  it("goes on from the count stored by an earlier version", () => {
    localStorage.setItem(
      `rp_tasbih_state_v1_${localTodayISO()}`,
      JSON.stringify({ count: 32, target: 33, autoEnabled: false, totalIncrements: 65, completedCycles: 1 }),
    );
    render(<WithIntl locale="en"><TasbihContent /></WithIntl>);
    tap(1);
    expect(stored()).toEqual({ count: 33, target: 33, autoEnabled: false, totalIncrements: 66, completedCycles: 2 });
    expect(screen.getByRole("status")).toHaveTextContent("Target reached. Alhamdulillah.");
    expect(document.querySelectorAll("[data-filled=true]")).toHaveLength(33);
  });

  it("reset keeps the day's total; undo brings the count back, then takes one back", () => {
    render(<WithIntl locale="en"><TasbihContent /></WithIntl>);
    tap(5);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(stored()).toMatchObject({ count: 0, totalIncrements: 5 });
    fireEvent.click(screen.getByRole("button", { name: "Undo reset" }));
    expect(stored()).toMatchObject({ count: 5, totalIncrements: 5 });
    fireEvent.click(screen.getByRole("button", { name: "Undo one" }));
    expect(stored()).toMatchObject({ count: 4, totalIncrements: 4 });
  });

  it("vibrates on each tap, longer at the end of a round, unless switched off", () => {
    const buzz = vi.fn();
    Object.defineProperty(navigator, "vibrate", { value: buzz, configurable: true });
    render(<WithIntl locale="en"><TasbihContent /></WithIntl>);
    tap(33);
    expect(buzz).toHaveBeenCalledTimes(33);
    expect(buzz.mock.calls[0][0]).toBe(12);
    expect(buzz.mock.calls[32][0]).toEqual([60, 60, 120]);
    fireEvent.click(screen.getByRole("switch", { name: "Vibrate while counting" }));
    tap(1);
    expect(buzz).toHaveBeenCalledTimes(33);
    expect(localStorage.getItem("rp_tasbih_vibrate")).toBe("0");
    Reflect.deleteProperty(navigator, "vibrate");
  });
});
