import { redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { needsClerk } from "@/lib/needs-clerk";
import { requestCookie } from "@/lib/request-cookie";
import { signedInFromCookie } from "@/lib/user-location";

/** Build-time switch, off unless VITE_ACCOUNT_REQUIRED="true": the app then asks for an account (see .env.example). */
export const accountRequired = (): boolean => import.meta.env.VITE_ACCOUNT_REQUIRED === "true";

/** Set for an hour when the account service cannot be reached: nobody misses iftar because sign-in is down. */
const BYPASS_COOKIE = "rp_account_bypass";

export function openWithoutAccount(): void {
  document.cookie = `${BYPASS_COOKIE}=1; path=/; max-age=3600; samesite=lax`;
}

/** App-shell pages that stay public: the district timetables (found through search) and Support. */
export function isOpenPath(pathname: string): boolean {
  return /^\/(support|sehri-iftar(\/[^/]+)?)\/?$/.test(pathname);
}

const mayEnter = createIsomorphicFn()
  .server((): boolean => needsClerk() || requestCookie().includes(`${BYPASS_COOKIE}=1`))
  // Not needsClerk(): a document opened on the sign-up page has Clerk without a session.
  .client((): boolean => signedInFromCookie(document.cookie) || document.cookie.includes(`${BYPASS_COOKIE}=1`));

/**
 * For beforeLoad: sends a signed-out visitor to sign-up, and an existing user back to this page after signing in.
 * It is a product gate, not the data guard: account data is only ever served behind authMiddleware.
 */
export function requireAccount({ location, preload }: { location: { pathname: string; href: string }; preload: boolean }): void {
  if (!accountRequired() || preload || isOpenPath(location.pathname) || mayEnter()) return;
  const query = new URLSearchParams({ redirect_url: location.href });
  // The Android app opens /today?app=android; the mark hides donations there and is read from the address.
  const app = new URL(location.href, "http://localhost").searchParams.get("app");
  if (app) query.set("app", app);
  throw redirect({ href: `/sign-up?${query}`, reloadDocument: true });
}
