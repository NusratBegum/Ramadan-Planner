// Worldwide city search for the location picker: Open-Meteo's free geocoding API (no key, CORS-enabled), called from
// the browser. Only name, country, coordinates and zone are kept; anything malformed is dropped.
import { coarse, isValidTimeZone, type StoredLocation } from "@/lib/user-location";

export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const GEOCODING_GET_URL = "https://geocoding-api.open-meteo.com/v1/get";

export interface CityResult {
  id: number;
  name: string;
  /** Region and country, for telling same-named places apart. */
  detail: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

/** Keeps the usable results of an Open-Meteo search response. */
export function parseCityResults(body: unknown): CityResult[] {
  const results = (body as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  const out: CityResult[] = [];
  for (const r of results as Record<string, unknown>[]) {
    const { id, name, latitude, longitude, timezone, country, admin1, country_code } = r ?? {};
    if (typeof name !== "string" || !name || typeof latitude !== "number" || typeof longitude !== "number") continue;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !isValidTimeZone(timezone)) continue;
    const detail = [admin1, country].filter((s): s is string => typeof s === "string" && s !== "" && s !== name).join(", ");
    out.push({
      id: typeof id === "number" ? id : out.length,
      name,
      detail,
      ...(typeof country_code === "string" ? { country_code } : {}),
      latitude,
      longitude,
      timezone,
    });
  }
  return out;
}

/** Up to 8 places matching `name`, named in `lang` (bn or en). Throws on a network or HTTP error. */
export async function searchCities(name: string, lang: "bn" | "en", signal?: AbortSignal): Promise<CityResult[]> {
  const params = new URLSearchParams({ name: name.trim().slice(0, 80), count: "8", language: lang, format: "json" });
  const res = await fetch(`${GEOCODING_URL}?${params}`, { signal });
  if (!res.ok) throw new Error(`geocoding ${res.status}`);
  return parseCityResults(await res.json());
}

/** The language a place name is written in, by its script. */
export const nameLanguage = (name: string): "bn" | "en" => (/[\u0980-\u09FF]/.test(name) ? "bn" : "en");

/** A saved city's name in `lang`, or null when it cannot be found again. Throws on a network or HTTP error. */
export async function cityNameIn(lang: "bn" | "en", { label, lat, lng }: StoredLocation): Promise<string | null> {
  if (!label) return null;
  // The search only knows a name in its own language, so find the city's id with that one, then ask for the other.
  const cities = await searchCities(label, nameLanguage(label));
  const city = cities.find((c) => coarse(c.latitude) === lat && coarse(c.longitude) === lng);
  if (!city) return null;
  const res = await fetch(`${GEOCODING_GET_URL}?id=${city.id}&language=${lang}`);
  if (!res.ok) throw new Error(`geocoding ${res.status}`);
  const { name } = (await res.json()) as { name?: unknown };
  return typeof name === "string" && name ? name.slice(0, 80) : null;
}
