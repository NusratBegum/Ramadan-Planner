import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarClock, ListChecks } from "lucide-react";
import { MotionConfig, m } from "motion/react";
import { useLocale, useTranslations } from "@/i18n/use-intl";
import { QuranIcon, SalahTimeIcon, TasbihIcon } from "@/components/icons/islamic-icons";
import { Chip } from "@/components/ui/chip";
import { scrollBehavior } from "@/lib/smooth-scroll";
import { cn } from "@/lib/utils";
import { AmalDemo } from "./amal-demo";

const FEATURES = [
  { key: "Today", screen: "today", Icon: SalahTimeIcon },
  { key: "Amal", screen: "plan", Icon: ListChecks },
  { key: "Quran", screen: "quran-1", Icon: QuranIcon },
  { key: "Time", screen: "timetable", Icon: CalendarClock },
  { key: "Dua", screen: "duas", Icon: TasbihIcon },
] as const;
type Feature = (typeof FEATURES)[number];

/** Two concentric arch lines (the page's one motif), drawn in the current colour. */
export function ArchLines({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 480" fill="none" preserveAspectRatio="xMidYMax meet" className={className}>
      <path d="M20 480V200C20 104 110 42 200 20C290 42 380 104 380 200V480" stroke="currentColor" strokeWidth="1.5" />
      <path d="M44 480V206C44 122 122 66 200 46C278 66 356 122 356 206V480" stroke="currentColor" strokeOpacity="0.5" />
    </svg>
  );
}

/** What the phone shows for a feature: the sample amal to tick, else a real screenshot (390×844) in the page's theme. */
function Screen({ f }: { f: Feature }) {
  const t = useTranslations("landing");
  const locale = useLocale() === "en" ? "en" : "bn";
  if (f.key === "Amal") return <AmalDemo />;
  return (["light", "dark"] as const).map((theme) => (
    <img
      key={theme}
      src={`/home/phone-${locale}-${theme}-${f.screen}.webp`}
      alt={t("shotAlt", { screen: t(`f${f.key}Tag`) })}
      width={390}
      height={844}
      loading="lazy"
      decoding="async"
      className={cn("h-auto w-full", theme === "light" ? "block dark:hidden" : "hidden dark:block")}
    />
  ));
}

/** The tinted panel with a phone rising from its foot. */
function Stage({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[32px] bg-rp-accent-tint pt-10", className)}>
      <ArchLines className="absolute inset-x-0 bottom-0 mx-auto h-[92%] text-rp-accent/40" />
      <div className="relative mx-auto h-full w-[288px] max-w-[calc(100%-2rem)] rounded-t-[44px] border-[10px] border-b-0 border-[#17211F] bg-[#17211F] shadow-[0_24px_60px_-20px_rgba(16,48,43,0.45)]">
        <div className="h-full overflow-hidden rounded-t-[34px] bg-rp-page">{children}</div>
      </div>
    </div>
  );
}

const isWide = () => window.matchMedia("(min-width: 835px)").matches;

/**
 * The five features, told by one phone. Regular width: the text scrolls and the phone stays, sliding to the screen
 * of the feature in the middle of the window. Below it: a row of cards to swipe. The chips name all five, show
 * which one is on and jump to any of them, so nothing depends on finding the scroll or the swipe.
 */
export function FeatureTour() {
  const t = useTranslations("landing");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = list.current;
    if (!ul || typeof IntersectionObserver === "undefined") return;
    // Regular width: the feature that crosses the middle line of the window.
    const middle = new IntersectionObserver(
      (entries) => {
        const hit = isWide() && entries.find((e) => e.isIntersecting);
        if (hit) setActive(Array.prototype.indexOf.call(ul.children, hit.target));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const li of ul.children) middle.observe(li);
    // Below it: how far the row is swiped (its ends are the first and the last card).
    const onSwipe = () => {
      const room = ul.scrollWidth - ul.clientWidth;
      if (room > 0) setActive(Math.round((ul.scrollLeft / room) * (FEATURES.length - 1)));
    };
    ul.addEventListener("scroll", onSwipe, { passive: true });
    return () => {
      middle.disconnect();
      ul.removeEventListener("scroll", onSwipe);
    };
  }, []);

  const jump = (i: number) => {
    const ul = list.current;
    if (!ul) return;
    const behavior = scrollBehavior();
    if (isWide()) ul.children[i].scrollIntoView({ behavior, block: "center" });
    else ul.scrollTo({ left: ((ul.scrollWidth - ul.clientWidth) * i) / (FEATURES.length - 1), behavior });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 regular:grid-cols-2 regular:gap-16">
      <div className="flex flex-col gap-4 regular:sticky regular:top-20 regular:order-2 regular:self-start">
        <Stage className="hidden h-[clamp(380px,calc(100dvh-13rem),620px)] regular:block">
          <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 170, damping: 26 }}>
            <m.div className="h-full" initial={false} animate={{ y: `${active * -100}%` }}>
              {FEATURES.map((f, i) => (
                <div key={f.key} inert={i !== active} data-screen={f.key} data-active={i === active || undefined} className="h-full overflow-x-hidden overflow-y-auto">
                  <Screen f={f} />
                </div>
              ))}
            </m.div>
          </MotionConfig>
        </Stage>
        <div role="group" aria-label={t("featTitle")} className="flex flex-wrap justify-center gap-2">
          {FEATURES.map((f, i) => (
            <Chip key={f.key} selected={i === active} onClick={() => jump(i)}>
              {t(`f${f.key}Tag`)}
            </Chip>
          ))}
        </div>
      </div>

      <ul
        ref={list}
        data-testid="feature-list"
        className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] medium:-mx-6 medium:snap-none medium:scroll-px-6 medium:px-6 regular:mx-0 regular:flex-col regular:gap-0 regular:overflow-visible regular:px-0 regular:pb-24"
      >
        {FEATURES.map((f, i) => (
          <li
            key={f.key}
            className="flex w-[86%] max-w-[380px] shrink-0 snap-start flex-col gap-6 rounded-[32px] bg-rp-surface p-5 regular:min-h-[min(60vh,500px)] regular:w-auto regular:max-w-none regular:justify-center regular:rounded-none regular:bg-transparent regular:p-0"
          >
            <div className="flex flex-col gap-4">
              <p className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-rp-input transition-colors duration-300",
                    i === active ? "bg-rp-live text-rp-on-live" : "bg-rp-accent-tint text-rp-icon",
                  )}
                >
                  <f.Icon size={24} />
                </span>
                <span className="rp-headline text-rp-accent">{t(`f${f.key}Tag`)}</span>
              </p>
              <h3 className="rp-h2 text-rp-ink regular:rp-h1">{t(`f${f.key}Title`)}</h3>
              <div className="rp-body flex flex-col gap-1 text-rp-muted">
                <p>{t(`f${f.key}1`)}</p>
                <p>{t(`f${f.key}2`)}</p>
              </div>
            </div>
            <Stage className={cn("mt-auto rounded-[24px] regular:hidden", f.key !== "Amal" && "h-[440px]")}>
              <Screen f={f} />
            </Stage>
          </li>
        ))}
      </ul>
    </div>
  );
}
