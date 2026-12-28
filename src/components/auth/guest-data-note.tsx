import { useTranslations } from "@/i18n/use-intl";
import { accountRequired } from "@/lib/account-wall";

/** On sign-up, for someone who used the app as a guest until an account became mandatory. */
export function GuestDataNote() {
  const t = useTranslations("auth");
  return accountRequired() ? <p className="rp-small my-4 rounded-rp-md bg-rp-accent-tint p-4 text-rp-ink">{t("guestDataNote")}</p> : null;
}
