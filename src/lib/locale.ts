import { getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { PLACE_COOKIE, parsePlaceCookie } from "@/lib/place-cookie";

export const LOCALES = ["bn", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "bn";

const COOKIE_NAME = "NEXT_LOCALE";

/** Unknown or missing values fall back to the default locale. */
export function parseLocale(value: string | undefined | null): Locale {
    return LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
}

/**
 * The language of a country: Bengali in Bangladesh, English everywhere else and when the country is unknown.
 * A request without Accept-Language is a crawler or a link preview, not a browser: it gets Bengali, the language
 * of the bare URLs in the sitemap and hreflang tags (src/lib/seo.ts), so those pages stay in search.
 */
export function negotiateLocale(acceptLanguage: string | undefined | null, country: string | undefined | null): Locale {
    if (!acceptLanguage) return DEFAULT_LOCALE;
    return country?.toUpperCase() === "BD" ? "bn" : "en";
}

/** The language the visitor picked, else that of the place they set, else that of the country they connect from. */
export async function getUserLocale(): Promise<Locale> {
    const cookie = getCookie(COOKIE_NAME);
    if (cookie) return parseLocale(cookie);
    const place = parsePlaceCookie(getCookie(PLACE_COOKIE))?.place;
    // "default" is Dhaka shown to someone who skipped the question, not where they are.
    const country = place && place.kind !== "default" ? place.country : getRequestHeader("x-vercel-ip-country");
    return negotiateLocale(getRequestHeader("accept-language"), country);
}

/** Attributes of the locale cookie: Secure in production (HTTPS only; browsers also accept it on http://localhost). */
export function localeCookieOptions() {
    return {
        path: "/",
        maxAge: 60 * 60 * 24 * 365, // 1 year
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
    };
}

export async function setUserLocale(locale: Locale): Promise<void> {
    setCookie(COOKIE_NAME, locale, localeCookieOptions());
}
