import { useId, useState } from "react";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import { ChecklistCards } from "@/components/plan/checklist";
import { progressCopy } from "@/components/plan/plan-logic";
import { Progress } from "@/components/ui/progress";
import { formatLocalizedNumber } from "@/lib/locale-number";

const ITEMS = ["sehri", "morningDhikr", "charity", "taraweeh"] as const;

/** The home page's Amal phone: the app's own checklist with sample amal to tick. Nothing is saved. */
export function AmalDemo() {
  const t = useTranslations("plan");
  const tLanding = useTranslations("landing");
  const locale = useLocale();
  const titleId = useId();
  const [done, setDone] = useState<readonly string[]>(["sehri"]);
  const n = (v: number) => formatLocalizedNumber(v, locale);
  const count = { done: n(done.length), total: n(ITEMS.length) };
  return (
    <div className="flex flex-col gap-3 bg-rp-page px-3 py-6 text-start">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h4 id={titleId} className="rp-headline text-rp-ink">
          {t("todayAmal")}
        </h4>
        <span aria-hidden="true" className="rp-headline tabular-nums text-rp-accent">
          {count.done}/{count.total}
        </span>
      </div>
      <Progress aria-hidden="true" value={(done.length / ITEMS.length) * 100} className="[&>*]:motion-reduce:transition-none" />
      <p className="rp-caption px-1 text-rp-muted">{tLanding("amalDemoNote")}</p>
      <ChecklistCards
        labelledBy={titleId}
        items={ITEMS.map((id) => ({ id, title: t(`items.${id}`), done: done.includes(id) }))}
        onToggle={({ id }, on) => setDone((d) => (on ? [...d, id] : d.filter((x) => x !== id)))}
      />
      {/* Under the rows, so they never move beneath the finger when this text changes. */}
      <p className="rp-small min-h-[2lh] px-1 text-rp-ink" aria-live="polite">
        <span className="sr-only">{t("progressRing", count)}. </span>
        {t(progressCopy(done.length, ITEMS.length))}
      </p>
    </div>
  );
}
