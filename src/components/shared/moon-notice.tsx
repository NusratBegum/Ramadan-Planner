import { MoonStar } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import { formatDayMonth, type Locale } from "@/components/timetable/timetable-logic";
import { shiftISO } from "@/lib/local-day";
import { moonToday, type MoonMonth } from "@/lib/moon";
import { cn } from "@/lib/utils";

/** Around the first and last days of Ramadan, while the moon has not been confirmed: says what is only expected. */
export function MoonNotice({ moon, todayISO, className }: { moon: MoonMonth | undefined; todayISO: string; className?: string }) {
  const t = useTranslations("moon");
  const locale = useLocale() as Locale;
  if (!moon || !todayISO) return null;
  const { day, wait } = moonToday(moon, todayISO);
  if (!wait) return null;
  const date = (roza: number) => formatDayMonth(shiftISO(moon.startISO, roza - 1), locale);
  // Eid follows the 29th or the 30th; from the 31st on (an unconfirmed start) today or tomorrow.
  const eid = Math.max(30, day);
  return (
    <aside
      aria-labelledby="moon-notice"
      data-testid="moon-notice"
      data-wait={wait}
      className={cn("flex gap-3 rounded-rp-md bg-rp-gold-tint p-4 text-rp-gold-text print:hidden", className)}
    >
      <MoonStar size={20} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <p id="moon-notice" className="rp-row font-semibold">
          {t("title")}
        </p>
        <p className="rp-small">{wait === "start" ? t("start", { date: date(1) }) : t("end", { first: date(eid), second: date(eid + 1) })}</p>
      </div>
    </aside>
  );
}
