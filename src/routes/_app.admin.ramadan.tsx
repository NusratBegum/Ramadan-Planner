import { createFileRoute } from "@tanstack/react-router";
import { pageHead, msg, rootData } from "@/lib/seo";
import { getAdminAccessAction } from "@/actions/admin-access";
import { RamadanDatesAdminPage } from "@/components/admin/ramadan-dates-admin";

export const Route = createFileRoute("/_app/admin/ramadan")({
  // Re-run on every visit: sign-in state can change between navigations.
  staleTime: 0,
  loader: () => getAdminAccessAction(),
  head: ({ matches }) => pageHead({ matches, title: msg(rootData(matches), "nav", "admin", "Admin") }),
  component: AdminRamadanRoute,
});

function AdminRamadanRoute() {
  return <RamadanDatesAdminPage access={Route.useLoaderData()} />;
}
