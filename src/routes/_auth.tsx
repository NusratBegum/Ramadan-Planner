import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth/auth-page";
import { needsClerk } from "@/lib/needs-clerk";

// Pathless layout replacing the old src/app/(auth)/layout.tsx: centered card, noindex.
export const Route = createFileRoute("/_auth")({
  // A guest's document has no Clerk (src/lib/needs-clerk.ts), so opening sign-in loads the page from the server.
  beforeLoad: ({ location, preload }) => {
    if (typeof document !== "undefined" && !preload && !needsClerk()) {
      throw redirect({ href: location.href, reloadDocument: true });
    }
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: () => (
    <AuthPage>
      <Outlet />
    </AuthPage>
  ),
});
