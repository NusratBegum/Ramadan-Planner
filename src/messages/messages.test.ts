import { describe, expect, it } from "vitest";
import bn from "./bn.json";
import en from "./en.json";

describe.each([
  ["bn", bn],
  ["en", en],
])("%s messages", (_, messages) => {
  it("have no em dash", () => {
    expect(JSON.stringify(messages, null, 1).split("\n").filter((line) => line.includes("—"))).toEqual([]);
  });

  it("do not say on the site pages that an account is not needed", () => {
    const site = JSON.stringify([messages.landing, messages.marketing, messages.common.metaDescription]);
    expect(site).not.toMatch(/অ্যাকাউন্ট (ছাড়া|লাগে না|লাগবে না|না খুললে)|সাইন-আপও? লাগে না|no sign-up|no account|without an account/i);
  });
});
