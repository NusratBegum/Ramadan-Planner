// Account server functions: export my data, delete my account. POST behind `authMiddleware` (HTTP 401 when
// signed out); the bodies live in src/server/account-impl.ts and are stripped from the client bundle.
import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/server/auth-middleware";
import { callAuthed } from "@/server/call-authed";
import { deleteAccountImpl, exportAccountDataImpl, setNewsletterImpl } from "@/server/account-impl";
import { getLocaleFromRequest } from "@/i18n/server";
import type { AccountResult } from "./account-schemas";

export type { AccountResult } from "./account-schemas";

const exportAccountDataFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(({ context }) => exportAccountDataImpl(context.userId, context.clerkId));

const deleteAccountFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(({ context }) => deleteAccountImpl(context.userId, context.clerkId));

const setNewsletterFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((optedIn: unknown) => optedIn === true)
  .handler(async ({ context, data }) => setNewsletterImpl(context.clerkId, data, await getLocaleFromRequest()));

export async function exportAccountDataAction(): Promise<AccountResult<string>> {
  return callAuthed(() => exportAccountDataFn());
}

export async function deleteAccountAction(): Promise<AccountResult<null>> {
  return callAuthed(() => deleteAccountFn());
}

export async function setNewsletterAction(optedIn: boolean): Promise<AccountResult<null>> {
  return callAuthed(() => setNewsletterFn({ data: optedIn }));
}
