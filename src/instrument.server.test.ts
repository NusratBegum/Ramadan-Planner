import { expect, it } from "vitest";
import { beforeSend, scrubEvent } from "./instrument.server";

it("a server error report carries no personal text", () => {
  const secret = "আমার ডায়েরি";
  const prisma = `\nInvalid \`prisma.dailyLog.upsert()\` invocation:\n{ journalText: "${secret}" }\n\nCan't reach database server at db.example:5432`;
  expect(scrubEvent({ type: undefined, message: "failed 3f2b8c1e-1111-4222-8333-444455556666 to a.b@example.com, user_2abcDEF" }).message).toBe(
    "failed [id] to [email], [id]",
  );
  const out = scrubEvent({
    type: undefined,
    message: prisma,
    logentry: { message: secret },
    extra: { arguments: [secret] },
    request: { data: secret, headers: { cookie: "x" } },
    user: { id: "user_1" },
    breadcrumbs: [{ message: secret }],
    exception: { values: [{ type: "Error", value: prisma }] },
  });
  expect(JSON.stringify(out)).not.toMatch(/ডায়েরি|cookie|user_1/);
  expect(out.message).toBe("Can't reach database server at db.example:5432");
  expect(out.exception?.values?.[0].value).toBe("Can't reach database server at db.example:5432");
});

it("Node's own warnings and signed-out visitors are not errors", () => {
  const at = (message: string) => beforeSend({ type: undefined, message });
  expect(at("(node:4) [DEP0169] DeprecationWarning: `url.parse()` is deprecated\n(Use `node --trace-warnings ...` to show where)")).toBeNull();
  expect(at("(Use `node --trace-warnings ...` to show where the warning was created)")).toBeNull();
  expect(at("[push/dispatch] push failed 500")).not.toBeNull();
  // A signed-out visitor's 401 is the answer meant for them.
  const thrown = (value: string) => beforeSend({ type: undefined, exception: { values: [{ type: "Error", value }] } });
  expect(thrown("Unauthorized")).toBeNull();
  expect(thrown("Can't reach database server")).not.toBeNull();
});
