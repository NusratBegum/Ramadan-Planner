import { createFileRoute } from "@tanstack/react-router";
import { pageHead, msg, rootData } from "@/lib/seo";
import { DuasPage } from "@/components/duas/duas-page";

// Public and in the sitemap (overrides the `_app` noindex like /timetable): the sourced Ramadan duas are static.
export const Route = createFileRoute("/_app/duas")({
  head: ({ matches }) => {
    const root = rootData(matches);
    const h = pageHead({
      matches,
      title: msg(root, "duas", "metaTitle", "Ramadan duas"),
      description: msg(root, "duas", "metaDescription"),
      canonicalPath: "/duas",
    });
    return { ...h, meta: [...h.meta, { name: "robots", content: "index, follow" }] };
  },
  // Each group is its own chunk, loaded only when it is on. The flags are build constants (vite.config.ts): while one is off
  // its unapproved texts are not in the bundle.
  loader: async () => ({
    quranDuas: import.meta.env.QURAN_DUAS ? (await import("@/lib/quran-duas")).QURAN_DUAS : [],
    dailyDuas: import.meta.env.DAILY_DUAS ? (await import("@/lib/daily-duas")).DAILY_DUAS : [],
  }),
  component: DuasRoute,
});

function DuasRoute() {
  return <DuasPage {...Route.useLoaderData()} />;
}
