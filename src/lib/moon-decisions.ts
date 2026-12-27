import { createIsomorphicFn } from "@tanstack/react-start";
import { MOON_COUNTRY, type MoonDecision } from "@/lib/moon";

/** The founder's moon decisions for a country; none when there are none, the table is missing or the database is down. */
export const loadMoonDecisions = createIsomorphicFn()
  .server(async (country: string | undefined): Promise<MoonDecision[]> => {
    if (country?.toUpperCase() !== MOON_COUNTRY) return [];
    try {
      const { readMoonDecisions } = await import("@/server/moon-decisions");
      return await readMoonDecisions();
    } catch {
      return []; // no database configured
    }
  })
  .client(async (): Promise<MoonDecision[]> => []);
