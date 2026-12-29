import { useState, type ComponentType, type ReactNode } from "react";
import { ArrowRight, CalendarClock, ChevronDown, ListChecks, MapPin } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import { Link } from "@/components/shared/link";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CheckIcon,
  CodeIcon,
  GlobeIcon,
  HeartIcon,
  QuranIcon,
  SalahTimeIcon,
  TasbihIcon,
  type IconProps,
} from "@/components/icons/islamic-icons";
import { AmalDemo } from "./amal-demo";
import { HeroShowcase } from "./hero-art";
import { MarketingShell, marketingSection, useStartHref } from "./marketing-shell";
import { heroLabel, heroLines, heroResult } from "@/components/prayer/prayer-hero";
import { SehriIftarPair } from "@/components/prayer/sehri-iftar-pair";
import { formatPrayerClock, formatRemaining } from "@/components/prayer/use-prayer-phase";
import { LocationSheet, saveLocation } from "@/components/onboarding/location-sheet";
import { useAuth } from "@/components/providers/auth-provider";
import { useDistrictLabel } from "@/components/layout/app-header";
import { useLiveTimes } from "@/components/today/use-live-times";
import { MoonNotice } from "@/components/shared/moon-notice";
import { moonToday } from "@/lib/moon";
import { districtOf, hijriLabelOf } from "@/components/today/home-overview";
import { useClockFormat } from "@/hooks/use-clock-format";
import { useStoredLocation } from "@/hooks/use-stored-location";
import { getPrayerPhase, todayISOInZone, type PhaseTimings } from "@/lib/prayer-phase";
import { cn } from "@/lib/utils";
import { DEFAULT_DISTRICT_ID, POPULAR_DISTRICT_IDS, districtById, districtName } from "@/lib/districts";
import { locationFromDistrict } from "@/lib/user-location";
import { SUPPORT_CONFIG } from "@/config/support";

type Icon = ComponentType<IconProps> | ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
type T = ReturnType<typeof useTranslations<"landing">>;

/** The tinted 44 icon tile used by feature tags, trust and install cards. */
export function IconTile({ Icon, className }: { Icon: Icon; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex size-11 shrink-0 items-center justify-center rounded-rp-input bg-rp-accent-tint text-rp-icon", className)}>
      <Icon size={24} />
    </span>
  );
}

export function Ticks({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-col gap-2", className)}>
      {items.map((item) => (
        <li key={item} className="rp-body flex items-start gap-2 text-rp-ink">
          <CheckIcon size={20} className="mt-0.5 shrink-0 text-rp-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Section heading: eyebrow, title, optional subtitle, centred. */
export function SectionHead({ id, eyebrow, title, sub }: { id: string; eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="rp-reveal mx-auto mb-10 flex max-w-[720px] flex-col gap-2 text-center regular:mb-14">
      <p className="rp-callout font-semibold text-rp-accent">{eyebrow}</p>
      <h2 id={id} className="rp-h1 text-rp-ink">
        {title}
      </h2>
      {sub ? <p className="rp-body text-rp-muted">{sub}</p> : null}
    </div>
  );
}

/** Two concentric arch lines (the page's one motif), drawn in the current colour. */
export function ArchLines({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 480" fill="none" preserveAspectRatio="xMidYMax meet" className={className}>
      <path d="M20 480V200C20 104 110 42 200 20C290 42 380 104 380 200V480" stroke="currentColor" strokeWidth="1.5" />
      <path d="M44 480V206C44 122 122 66 200 46C278 66 356 122 356 206V480" stroke="currentColor" strokeOpacity="0.5" />
    </svg>
  );
}

function PhoneFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-[44px] border-[10px] border-[#17211F] bg-[#17211F] shadow-[0_24px_60px_-20px_rgba(16,48,43,0.45)]", className)}>
      <div className="overflow-hidden rounded-[34px]">{children}</div>
    </div>
  );
}

/** A real app screenshot (390×844 CSS px, served at 2x) in a plain phone frame, matching the page's theme. */
function Phone({ screen, alt, className }: { screen: string; alt: string; className?: string }) {
  const locale = useLocale() === "en" ? "en" : "bn";
  return (
    <PhoneFrame className={className}>
      {(["light", "dark"] as const).map((theme) => (
        <img
          key={theme}
          src={`/home/phone-${locale}-${theme}-${screen}.webp`}
          alt={alt}
          width={390}
          height={844}
          loading="lazy"
          decoding="async"
          className={cn("h-auto w-full", theme === "light" ? "block dark:hidden" : "hidden dark:block")}
        />
      ))}
    </PhoneFrame>
  );
}

/** Next prayer row under the Sehri/Iftar pair: label, the prayer, its time and the countdown. */
function NextPrayerRow({ timings, timeZone, now }: { timings: PhaseTimings; timeZone: string; now: Date }) {
  const t = useTranslations("prayer");
  const tSalah = useTranslations("salah");
  const locale = useLocale();
  const [clockFormat] = useClockFormat();
  const r = heroResult(getPrayerPhase(now, timings), timings, now, false);
  const { eyebrow, title } = heroLines(heroLabel(r, timings, t, tSalah, false), r, t, tSalah);
  return (
    <div className="flex min-h-[76px] items-center gap-4 rounded-rp-lg bg-rp-surface px-4 py-3">
      <IconTile Icon={SalahTimeIcon} />
      <div className="min-w-0 flex-1">
        <p className="rp-small text-rp-muted">{eyebrow}</p>
        <p className="rp-headline text-rp-ink">{title}</p>
      </div>
      <div className="text-end" suppressHydrationWarning>
        <p className="rp-h2 whitespace-nowrap tabular-nums text-rp-ink">{formatPrayerClock(r.next.at, timeZone, locale, clockFormat)}</p>
        <p className="rp-small text-rp-accent">{formatRemaining(r.remainingMs, locale)}</p>
      </div>
    </div>
  );
}

/** The place in the live card: the divisional towns switch it at once, the last item opens the full picker. */
function PlaceMenu({ label, onOther }: { label: string; onOther: () => void }) {
  const t = useTranslations("landing");
  const locale = useLocale();
  const stored = useStoredLocation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-rp-input px-2 hover:text-rp-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rp-focus">
        <span aria-hidden="true" className="size-2 rounded-rp-full bg-rp-accent" />
        {label}
        <ChevronDown size={20} aria-hidden="true" className="text-rp-accent" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuRadioGroup
          value={stored ? (stored.districtId ?? "") : DEFAULT_DISTRICT_ID}
          onValueChange={(id) => saveLocation(locationFromDistrict(districtById(id)!))}
        >
          {POPULAR_DISTRICT_IDS.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} className="min-h-11 text-base">
              {districtName(districtById(id)!, locale)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onOther} className="min-h-11 text-base">
          <MapPin aria-hidden="true" />
          {t("chooseDistrict")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const FEATURES = [
  { key: "Today", screen: "today", Icon: SalahTimeIcon },
  { key: "Amal", screen: "plan", Icon: ListChecks },
  { key: "Quran", screen: "quran-1", Icon: QuranIcon },
  { key: "Time", screen: "timetable", Icon: CalendarClock },
  { key: "Dua", screen: "duas", Icon: TasbihIcon },
] as const;

export function FeatureRow({ f, index, t }: { f: (typeof FEATURES)[number]; index: number; t: T }) {
  const tag = t(`f${f.key}Tag`);
  return (
    <li className="rp-reveal grid grid-cols-[minmax(0,1fr)] items-center gap-8 regular:grid-cols-2 regular:gap-16">
      <div className={cn("flex flex-col gap-4", index % 2 === 1 && "regular:order-2")}>
        <p className="flex items-center gap-3">
          <IconTile Icon={f.Icon} />
          <span className="rp-headline text-rp-accent">{tag}</span>
        </p>
        <h3 className="rp-h2 text-rp-ink regular:rp-h1">{t(`f${f.key}Title`)}</h3>
        <div className="rp-body flex flex-col gap-1 text-rp-muted">
          <p>{t(`f${f.key}1`)}</p>
          <p>{t(`f${f.key}2`)}</p>
        </div>
      </div>
      <div
        className={cn(
          "relative flex justify-center overflow-hidden rounded-[32px] bg-rp-accent-tint pt-12 regular:pt-16",
          // The screenshots are cut at the panel's foot; the demo is shown whole, whatever the text size.
          f.key === "Amal" ? "pb-12 regular:min-h-[560px]" : "h-[440px] regular:h-[560px]",
        )}
      >
        <ArchLines className="absolute inset-x-0 bottom-0 mx-auto h-[92%] text-rp-accent/40" />
        {f.key === "Amal" ? (
          <PhoneFrame className="relative w-[288px] max-w-full self-start">
            <AmalDemo />
          </PhoneFrame>
        ) : (
          <Phone screen={f.screen} alt={t("shotAlt", { screen: tag })} className="relative w-[260px] self-start regular:w-[276px]" />
        )}
      </div>
    </li>
  );
}

/**
 * The web homepage (Figma page 11, "Homepage v2", founder approved): hero with today's live times and other
 * real screens in a phone over the vector arch art, then five feature demos (real screenshots), a
 * 30-second screen recording, trust, install, support and the footer. Every time is live from /api/timings.
 */
export { useFooterYear } from "./marketing-shell";

export function LandingPage({
  serverYear = new Date().getFullYear(),
  initialNow,
}: {
  serverYear?: number;
  initialNow?: Date;
  /** Dhaka's times from the server render (null on client navigation or when the source failed). */
}) {
  const t = useTranslations("landing");
  const tHome = useTranslations("home");
  const tPrayer = useTranslations("prayer");
  const locale = useLocale();
  const lang = locale === "en" ? "en" : "bn";
  const { user } = useAuth();
  const tAuth = useTranslations("auth");
  const tMarketing = useTranslations("marketing");
  const startHref = useStartHref();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { home, phaseTimings, timeZone, now } = useLiveTimes(initialNow);
  const chosen = useDistrictLabel();
  const timings = home.timings;
  // The chosen district, else Dhaka (the times' fallback) in the UI language; a device position outside the
  // districts takes the API's label.
  const stored = useStoredLocation();
  const place =
    chosen ??
    (stored && timings ? districtOf(timings.location) : districtName(districtById(DEFAULT_DISTRICT_ID)!, locale));
  const tMoon = useTranslations("moon");
  const todayISO = todayISOInZone(now, timeZone);
  const hijriDate = timings ? hijriLabelOf(timings, locale, (v) => tHome("hijri", v)) : undefined;
  const hijri = hijriDate && timings?.moon && moonToday(timings.moon, todayISO).expected ? tMoon("expectedDate", { date: hijriDate }) : hijriDate;
  const fresh = !home.cached && timings?.source;
  const weekday = (() => {
    try {
      return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD-u-nu-beng" : "en-GB", { weekday: "long", timeZone }).format(now);
    } catch {
      return "";
    }
  })();
  const dateLine = [weekday, hijri, place].filter(Boolean).join(" · ");
  const repo = SUPPORT_CONFIG.repoUrl;
  const section = marketingSection;

  return (
    <MarketingShell serverYear={serverYear}>
        {/* 01 Hero */}
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid w-full max-w-[1296px] grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-8 pb-16 medium:px-6 regular:grid-cols-[minmax(0,1fr)_minmax(0,560px)] regular:items-center regular:gap-12 regular:px-12 regular:pt-16 regular:pb-24"
        >
          <div className="flex flex-col gap-4">
            <p className="rp-callout text-rp-accent" data-testid="landing-date" suppressHydrationWarning>
              {dateLine}
            </p>
            <h1 id="hero-title" className="rp-h1 text-rp-ink medium:rp-display-l">
              {t("heroTitle")}
            </h1>
            <p className="rp-body max-w-[640px] text-rp-muted regular:rp-greeting regular:font-normal">{t("heroSubtitle")}</p>
            <div className="mt-2 flex flex-col gap-3 medium:flex-row medium:gap-4">
              {user ? (
                <Link href={startHref} className={cn(buttonVariants({ size: "lg" }), "w-full medium:w-auto")}>
                  {tMarketing("openApp")}
                </Link>
              ) : (
                <>
                  <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "w-full medium:w-auto")} data-testid="landing-sign-up">
                    {tAuth("signup")}
                  </Link>
                  <Link href="/sign-in" className={cn(buttonVariants({ variant: "soft", size: "lg" }), "w-full medium:w-auto")} data-testid="landing-sign-in">
                    {tAuth("login")}
                  </Link>
                </>
              )}
            </div>

            <MoonNotice moon={timings?.moon} todayISO={todayISO} className="mt-4" />

            {/* Today's real times. */}
            <section aria-labelledby="landing-today" data-testid="landing-sample" className="mt-4 flex flex-col gap-2">
              <h2 id="landing-today" className="rp-headline text-rp-ink">
                <PlaceMenu label={t("todayIn", { place })} onOther={() => setSheetOpen(true)} />
              </h2>
              {timings && phaseTimings ? (
                <>
                  <SehriIftarPair timings={phaseTimings} timeZone={timeZone} />
                  <NextPrayerRow timings={phaseTimings} timeZone={timeZone} now={now} />
                </>
              ) : (
                <div role="status" className="flex h-[166px] items-end rounded-rp-lg bg-rp-surface p-6 text-rp-muted motion-safe:animate-pulse">
                  <span className="rp-small">{home.status === "error" ? t("timesUnavailable") : t("timesLoading")}</span>
                </div>
              )}
              {/* Only when the times are saved ones not confirmed yet; the sources themselves are in the footer. */}
              {timings && !fresh ? (
                <p className="rp-small text-rp-muted" data-testid="landing-sample-source">
                  {tPrayer("sampleSource", { source: tHome("sourceUnverified") })}
                </p>
              ) : null}
            </section>
          </div>

          <HeroShowcase alt={t("heroArtLabel")} className="mx-auto w-full max-w-[560px]" />
        </section>

        {/* 02 Feature demos */}
        <section id="features" aria-labelledby="features-title" className={section}>
          <SectionHead id="features-title" eyebrow={t("featEyebrow")} title={t("featTitle")} sub={t("featSub")} />
          <ul className="flex flex-col gap-16 regular:gap-24">
            {FEATURES.map((f, i) => (
              <FeatureRow key={f.key} f={f} index={i} t={t} />
            ))}
          </ul>
        </section>

        {/* 03 Demo video: a real screen recording, no sound, loaded only when played. */}
        <section aria-labelledby="video-title" className="bg-rp-surface">
          <div className={section}>
            <SectionHead id="video-title" eyebrow={t("videoEyebrow")} title={t("videoTitle")} />
            <div className="mx-auto max-w-[960px] overflow-hidden rounded-rp-xl border border-rp-rule bg-rp-page shadow-[0_24px_60px_-28px_rgba(16,48,43,0.4)]">
              <div aria-hidden="true" className="flex h-10 items-center gap-2 border-b border-rp-rule px-4">
                <span className="size-3 rounded-rp-full bg-rp-rule" />
                <span className="size-3 rounded-rp-full bg-rp-rule" />
                <span className="size-3 rounded-rp-full bg-rp-rule" />
              </div>
              <video
                controls
                muted
                playsInline
                preload="none"
                poster={`/home/demo-${lang}.webp`}
                aria-label={t("videoLabel")}
                width={1280}
                height={720}
                className="block aspect-video h-auto w-full bg-rp-page"
              >
                <source src={`/home/demo-${lang}.mp4`} type="video/mp4" />
              </video>
            </div>
          </div>
        </section>

        {/* 04 Trust */}
        <section aria-labelledby="trust-title" className={section}>
          <SectionHead id="trust-title" eyebrow={t("trustEyebrow")} title={t("trustTitle")} />
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 medium:grid-cols-3 regular:gap-6">
            {(
              [
                [HeartIcon, 1],
                [SalahTimeIcon, 2],
                [CodeIcon, 3],
              ] as const
            ).map(([Icon, n]) => (
              <li key={n} className="rp-reveal flex flex-col gap-3 rounded-rp-xl bg-rp-surface p-6">
                <IconTile Icon={Icon} />
                <h3 className="rp-headline text-rp-ink">{t(`trust${n}Title`)}</h3>
                <p className="rp-body text-rp-muted">{t(`trust${n}Body`)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 05 Install: no store badges until the apps are listed. */}
        <section id="install" aria-labelledby="install-title" className="bg-rp-surface">
          <div className={section}>
            <SectionHead id="install-title" eyebrow={t("installEyebrow")} title={t("installTitle")} sub={t("installSub")} />
            {/* One row: the web app is live; the store and desktop apps get a line, not three "coming soon" cards. */}
            <div className="rp-reveal flex flex-col gap-4 rounded-rp-xl bg-rp-page p-6 regular:flex-row regular:items-center regular:gap-6">
              <IconTile Icon={GlobeIcon} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className="rp-headline text-rp-ink">{t("webTitle")}</h3>
                <p className="rp-body text-rp-muted">{t("webBody")}</p>
                <p className="rp-small text-rp-muted">{t("installOthers")}</p>
              </div>
              <Link href={startHref} className={cn(buttonVariants(), "self-start regular:self-center")}>
                {t("openInBrowser")}
              </Link>
            </div>
          </div>
        </section>

        {/* 06 Support & contribute */}
        <section id="support" aria-labelledby="support-title" className={cn("rp-web-only", section)}>
          <div className="relative flex flex-col gap-6 overflow-hidden rounded-[32px] bg-rp-live p-8 text-rp-on-live regular:flex-row regular:items-center regular:p-12">
            <ArchLines className="pointer-events-none absolute -right-16 bottom-0 hidden h-[110%] text-rp-on-live/50 regular:block" />
            <div className="relative flex flex-1 flex-col gap-4">
              <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-rp-md bg-black/15">
                <HeartIcon size={28} />
              </span>
              <h2 id="support-title" className="rp-h1">
                {t("supportTitle")}
              </h2>
              <p className="rp-body max-w-[720px]">{t("supportBody")}</p>
            </div>
            <div className="relative flex flex-col gap-3 medium:flex-row medium:items-center regular:me-24">
              <Link href="/support" className={cn(buttonVariants({ variant: "soft", size: "lg" }), "bg-rp-page text-rp-accent hover:bg-rp-page/90")}>
                {t("supportCta")}
              </Link>
              <a
                href={repo}
                rel="noopener noreferrer"
                target="_blank"
                className="rp-button inline-flex min-h-11 items-center gap-2 rounded-rp-input px-3 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {t("viewSource")}
                <ArrowRight size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      <LocationSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </MarketingShell>
  );
}
