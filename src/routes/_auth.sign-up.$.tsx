import { createFileRoute } from "@tanstack/react-router";
import { msg, pageHead, rootData } from "@/lib/seo";
import { SignUp } from "@clerk/tanstack-react-start";
import { GuestDataNote } from "@/components/auth/guest-data-note";
import { accountRequired } from "@/lib/account-wall";
import { ClerkGate } from "@/components/auth/clerk-unavailable";

export const Route = createFileRoute("/_auth/sign-up/$")({
  // Title in the UI language (was English in the Bengali UI, #48). The _auth layout keeps these pages noindex.
  head: ({ matches }) => pageHead({ matches, title: msg(rootData(matches), "auth", "signup", "Create an account") }),
  component: () => (
    <ClerkGate mode="signUp">
      <GuestDataNote />
      <SignUp
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/today"
        // A new account chooses its place first; /welcome goes on to Today when this device already has one.
        forceRedirectUrl={accountRequired() ? "/welcome" : undefined}
        signInFallbackRedirectUrl="/today"
      />
    </ClerkGate>
  ),
});
