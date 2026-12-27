// Ramadan dates (/admin/ramadan). POST server functions behind authMiddleware (401 when signed out); admin rights and
// the input are checked inside the Impl on every call (src/server/ramadan-dates-admin-impl.ts).
import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/server/auth-middleware";
import { callAuthed } from "@/server/call-authed";
import { getRamadanDatesImpl, saveRamadanDatesImpl } from "@/server/ramadan-dates-admin-impl";
import type { RamadanDatesResult, SaveRamadanDatesInput } from "./ramadan-dates-admin-schemas";

const getFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(({ context }) => getRamadanDatesImpl(context.userId));

const saveFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => input)
  .handler(({ data, context }) => saveRamadanDatesImpl(context.userId, data));

export async function getRamadanDatesAction(): Promise<RamadanDatesResult> {
  return callAuthed(() => getFn());
}

export async function saveRamadanDatesAction(input: SaveRamadanDatesInput): Promise<RamadanDatesResult> {
  return callAuthed(() => saveFn({ data: input }));
}
