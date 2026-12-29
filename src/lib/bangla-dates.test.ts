import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// iPhone and Safari write "28 ডিসেম্বর" for plain bn-BD (Node and Chrome write ২৮), so the digits are named.
describe("Bengali dates", () => {
  it("name the Bengali digits wherever a date is formatted", () => {
    const src = path.join(process.cwd(), "src");
    const bare = fs
      .readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
      .filter((f) => fs.readFileSync(path.join(src, f), "utf8").includes('"bn-BD"'));
    expect(bare).toEqual([]);
  });
});
