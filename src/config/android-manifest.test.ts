import fs from "node:fs";
import { expect, it } from "vitest";

// androidbrowserhelper 2.7.4 enables this activity on every launch and crashes when the app does not declare it.
it("the Android app declares ManageDataLauncherActivity", () => {
  expect(fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8")).toContain(
    'android:name="com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity"',
  );
});
