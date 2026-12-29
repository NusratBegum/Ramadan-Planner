import { createFileRoute, redirect } from "@tanstack/react-router";

// The search by meaning moved into the Quran search: old links and bookmarks go there.
export const Route = createFileRoute("/_app/ask")({
  beforeLoad: () => {
    throw redirect({ to: "/quran", statusCode: 301 });
  },
});
