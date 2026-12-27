"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import type { AdminAccess } from "@/actions/admin-access";
import { getRamadanDatesAction, saveRamadanDatesAction } from "@/actions/ramadan-dates-admin";
import { canConfirmEnd, startChoices, startKnownFrom, type RamadanDatesDTO } from "@/actions/ramadan-dates-admin-schemas";
import { AdminGate } from "@/components/admin/announcements-admin-page";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ChoiceRows, StatusNote } from "@/components/settings/settings-ui";
import { digits, formatDayMonth, type Locale } from "@/components/timetable/timetable-logic";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { shiftISO } from "@/lib/local-day";

export function RamadanDatesAdminPage({ access }: { access: AdminAccess }) {
  return (
    <AdminGate access={access}>
      <AdminTabs current="/admin/ramadan" />
      <RamadanDatesAdmin />
    </AdminGate>
  );
}

export function RamadanDatesAdmin() {
  const t = useTranslations("ramadanDates");
  const locale = useLocale() as Locale;
  const [stored, setStored] = useState<RamadanDatesDTO | null>(null);
  const [draft, setDraft] = useState({ startISO: "", startConfirmed: false, days: null as 29 | 30 | null });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const show = (data: RamadanDatesDTO) => {
    setStored(data);
    const { startISO, startConfirmed, days } = data.decision ?? { startISO: data.calculatedISO, startConfirmed: false, days: null };
    setDraft({ startISO, startConfirmed, days });
  };
  useEffect(() => {
    void getRamadanDatesAction().then((res) => (res.ok ? show(res.data) : setError(res.error)));
  }, []);

  const errorText = error && t(error === "not_ready" ? "notReady" : stored ? "saveError" : "loadError");
  const day = (iso: string) => formatDayMonth(iso, locale);
  const startOpen = stored !== null && stored.todayISO >= startKnownFrom(draft.startISO, stored.calculatedISO);
  const endOpen = stored !== null && draft.startConfirmed && canConfirmEnd(draft.startISO, stored.todayISO);
  const eid = (days: number) => day(shiftISO(draft.startISO, days));

  const change = (next: Partial<typeof draft>) => {
    setSaved(false);
    setError(null);
    setDraft((prev) => {
      const d = { ...prev, ...next };
      // Another start, or one no longer confirmed, needs its own confirmations.
      if (next.startISO) Object.assign(d, { startConfirmed: false, days: null });
      if (!d.startConfirmed) d.days = null;
      return d;
    });
  };

  const save = async () => {
    if (!stored) return;
    setBusy(true);
    const res = await saveRamadanDatesAction({ year: stored.year, ...draft });
    setBusy(false);
    setSaved(res.ok);
    setError(res.ok ? null : res.error);
    if (res.ok) show(res.data);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5" data-testid="ramadan-dates-admin">
      <header className="space-y-2">
        <h1 className="rp-large-title text-rp-ink">{stored ? t("title", { year: digits(stored.year, locale) }) : t("titlePlain")}</h1>
        <p className="rp-body rp-measure text-rp-muted">{t("intro")}</p>
      </header>
      {stored ? (
        <>
          <section className="space-y-2">
            <h2 className="rp-h2 text-rp-ink">{t("start")}</h2>
            <ChoiceRows
              name="ramadan-start"
              label={t("start")}
              value={draft.startISO}
              onChange={(startISO) => change({ startISO })}
              options={startChoices(stored.calculatedISO).map((iso) => ({
                value: iso,
                label: iso === stored.calculatedISO ? t("calculated", { date: day(iso) }) : day(iso),
              }))}
            />
            {startOpen ? (
              <ChoiceRows
                name="ramadan-start-status"
                label={t("startStatus")}
                value={draft.startConfirmed ? "confirmed" : "expected"}
                onChange={(v) => change({ startConfirmed: v === "confirmed" })}
                options={[
                  { value: "expected", label: t("expected") },
                  { value: "confirmed", label: t("confirmed") },
                ]}
              />
            ) : (
              <p className="rp-small text-rp-muted">{t("startLater", { date: day(startKnownFrom(draft.startISO, stored.calculatedISO)) })}</p>
            )}
          </section>
          <section className="space-y-2">
            <h2 className="rp-h2 text-rp-ink">{t("end")}</h2>
            {endOpen ? (
              <ChoiceRows
                name="ramadan-end"
                label={t("end")}
                value={String(draft.days ?? "")}
                onChange={(v) => change({ days: v === "29" ? 29 : v === "30" ? 30 : null })}
                options={[
                  { value: "", label: t("endOpen") },
                  { value: "29", label: t("endDays", { days: digits(29, locale), date: eid(29) }) },
                  { value: "30", label: t("endDays", { days: digits(30, locale), date: eid(30) }) },
                ]}
              />
            ) : (
              <p className="rp-small text-rp-muted">{t("endLater", { date: day(shiftISO(draft.startISO, 28)) })}</p>
            )}
          </section>
          <p className="rp-row text-rp-ink" data-testid="ramadan-preview">
            {t(draft.startConfirmed ? "previewConfirmed" : "previewExpected", { date: day(draft.startISO) })}{" "}
            {draft.days ? t("previewEid", { date: eid(draft.days) }) : t("previewEidOpen", { first: eid(29), second: eid(30) })}
          </p>
          <Button type="button" onClick={save} disabled={busy} className="self-start">
            {t("save")}
          </Button>
        </>
      ) : error ? null : (
        <Skeleton className="h-80 rounded-rp-lg" />
      )}
      <StatusNote error={errorText} status={saved ? t("saved") : null} />
    </div>
  );
}
