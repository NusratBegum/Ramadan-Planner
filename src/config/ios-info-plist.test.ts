import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("says why the iPhone app asks for the location: without it iOS refuses every request, unasked", () => {
  expect(readFileSync("ios/App/App/Info.plist", "utf8")).toMatch(/<key>NSLocationWhenInUseUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
});
