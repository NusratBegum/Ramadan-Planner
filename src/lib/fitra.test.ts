import { describe, expect, it } from "vitest";
import { ANNOUNCED_FITRA, currentFitra, fitraTotal } from "./fitra";

const RATE = { hijriYear: 1448, lowest: 1, highest: 2, announced: "2027-02-20", sourceUrl: "https://islamicfoundation.gov.bd/x" };

describe("currentFitra", () => {
  it("shows an announced rate only in the year it was announced", () => {
    expect(currentFitra("2027-03-01", RATE)).toBe(RATE);
    expect(currentFitra("2028-02-01", RATE)).toBeNull();
    expect(currentFitra("2027-03-01", null)).toBeNull();
  });

  it("an announced rate names its official source", () => {
    if (ANNOUNCED_FITRA) expect(new URL(ANNOUNCED_FITRA.sourceUrl).hostname).toMatch(/islamicfoundation\.gov\.bd$/);
  });
});

describe("fitraTotal", () => {
  it("is people x rate, in either digit set", () => {
    expect(fitraTotal("৫", "১২০")).toBe(600);
    expect(fitraTotal("4", "1,200.50")).toBe(4802);
  });

  it("is null until both are usable (whole people, a rate above 0)", () => {
    for (const [people, rate] of [["", "100"], ["4", ""], ["0", "100"], ["2.5", "100"], ["-2", "100"], ["4", "0"], ["4", "-5"], ["x", "100"]]) {
      expect(fitraTotal(people, rate), `${people} x ${rate}`).toBeNull();
    }
  });
});
