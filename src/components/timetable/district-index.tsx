import { useState } from "react";
import { SearchIcon } from "@/components/icons/islamic-icons";
import { Link } from "@/components/shared/link";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import { DIVISIONS, districtName, matchDistricts } from "@/lib/districts";
import { formatLocalizedNumber } from "@/lib/locale-number";

/** The 64 districts by division, each linking to its own sehri and iftar timetable. */
export function DistrictIndex() {
  const t = useTranslations("timetablePage");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  // Bengali or English, whatever the page's language, and older spellings ("Comilla").
  const found = query.trim() ? new Set(matchDistricts(query, 64)) : null;
  const divisions = found
    ? DIVISIONS.map((d) => ({ ...d, districts: d.districts.filter((x) => found.has(x)) })).filter((d) => d.districts.length > 0)
    : DIVISIONS;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="rp-large-title text-rp-ink">{t("districtsTitle")}</h1>
        <p className="rp-body text-rp-muted">{t("districtsBody")}</p>
      </div>
      <div className="space-y-2">
        <div className="relative">
          <SearchIcon size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-rp-muted" />
          <Input
            type="search"
            autoComplete="off"
            aria-label={t("districtSearch")}
            placeholder={t("districtSearch")}
            value={query}
            maxLength={60}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 rounded-rp-full border-rp-input bg-rp-surface pl-11"
          />
        </div>
        <p role="status" className="rp-small px-4 text-rp-muted">
          {found === null
            ? null
            : found.size === 0
              ? t("districtNone")
              : t("districtFound", { count: locale === "en" ? found.size : formatLocalizedNumber(found.size, locale) })}
        </p>
      </div>
      {divisions.map(({ town, districts }) => (
        <section key={town.id} aria-labelledby={`division-${town.id}`} className="space-y-2">
          <h2 id={`division-${town.id}`} className="rp-headline text-rp-ink">
            {t("division", { name: districtName(town, locale) })}
          </h2>
          <Card className="rounded-rp-lg px-2 py-2">
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] medium:grid-cols-3">
              {districts.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/sehri-iftar/${d.id}`}
                    className="rp-body flex min-h-11 items-center rounded-rp-input px-3 text-rp-ink hover:bg-rp-accent-tint hover:text-rp-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rp-focus"
                  >
                    {districtName(d, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </div>
  );
}
