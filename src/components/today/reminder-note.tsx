import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { REMINDERS_HREF } from "@/components/prayer/prayer-list";
import { useNotificationPermission } from "@/components/reminders/use-guest-local-reminders";
import { PERMISSION_EVENT, hasNativeReminders } from "@/lib/native-reminders";
import { Link } from "@/components/shared/link";
import { useTranslations } from "@/i18n/use-intl";
import { hasPushSubscription } from "@/lib/push-subscribe";

/** Under the prayers when a bell is on: what the reminder still needs, or (guests) that the app has to be open. */
export function ReminderNote() {
  const t = useTranslations("reminders");
  const { isGuest } = useAuth();
  const allowed = useNotificationPermission() === "granted";
  // Signed in, reminders come by push: true until checked, so the note does not flash.
  const [subscribed, setSubscribed] = useState(true);
  useEffect(() => {
    if (isGuest) return;
    let live = true;
    const check = () => void hasPushSubscription().then((on) => live && setSubscribed(on));
    check();
    window.addEventListener(PERMISSION_EVENT, check);
    return () => {
      live = false;
      window.removeEventListener(PERMISSION_EVENT, check);
    };
  }, [isGuest]);
  // `allowed` is false while hydrating, so the app check cannot differ from the server render.
  if (allowed && (hasNativeReminders() || (!isGuest && subscribed))) return null;
  return (
    <Link href={REMINDERS_HREF} data-testid="reminder-note" className="rp-caption rp-measure flex min-h-11 items-center text-rp-accent">
      {allowed && isGuest ? t("guestNotifyBody") : `${t("pushOffTitle")} · ${t("pushOffBody")}`}
    </Link>
  );
}
