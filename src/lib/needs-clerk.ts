import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { requestCookie } from "@/lib/request-cookie";
import { signedInFromCookie } from "@/lib/user-location";

type ClerkContext = { clerkInitialState?: { __internal_clerk_state?: { __clerk_ssr_state?: { userId?: string | null } } } };

/**
 * Whether this document loads Clerk's own JavaScript (333 KB): someone with a session, or a sign-in / sign-up page.
 * The server decides once per page load and writes it on <html data-clerk>; the browser only reads that. A guest's
 * document never starts Clerk later: src/routes/_auth.tsx and PageCacheRefresh (__root.tsx) load a new one instead.
 */
export const needsClerk = createIsomorphicFn()
  .server((onAuthPage?: boolean): boolean => {
    // The session Clerk's middleware found also counts: right after a handshake the request has no cookie yet.
    const context = getGlobalStartContext() as ClerkContext | undefined;
    const userId = context?.clerkInitialState?.__internal_clerk_state?.__clerk_ssr_state?.userId;
    return Boolean(onAuthPage || userId) || signedInFromCookie(requestCookie());
  })
  .client((): boolean => document.documentElement.hasAttribute("data-clerk"));
