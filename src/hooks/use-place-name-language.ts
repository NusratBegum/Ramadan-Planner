import { useEffect } from "react";
import { useStoredLocation } from "@/hooks/use-stored-location";
import { useLocale } from "@/i18n/use-intl";
import { readStoredLocation, writeStoredLocation } from "@/lib/user-location";

/**
 * A searched city is saved with its name in the language of that moment ("ব্যাংকক"). When the UI is in the other
 * language, look the name up again and save it. Offline, or for a city with no translation, the saved name stays.
 * shortcut: a city with no name in the UI language is looked up again on each app start; remember misses if that grows.
 */
export function usePlaceNameLanguage() {
  const lang = useLocale().startsWith("bn") ? "bn" : "en";
  const stored = useStoredLocation();
  useEffect(() => {
    if (stored?.kind !== "city" || !stored.label) return;
    let stale = false;
    void (async () => {
      try {
        const { cityNameIn, nameLanguage } = await import("@/lib/geocoding");
        if (nameLanguage(stored.label!) === lang) return;
        const label = await cityNameIn(lang, stored);
        // Read again: another place or setting may have been saved meanwhile.
        const now = readStoredLocation();
        if (stale || !label || label === stored.label || now?.label !== stored.label) return;
        writeStoredLocation({ ...now!, label });
      } catch {
        // No network: the saved name stays.
      }
    })();
    return () => {
      stale = true;
    };
  }, [stored, lang]);
}
