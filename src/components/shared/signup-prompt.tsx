"use client";

import { useTranslations } from "@/i18n/use-intl";
import { Link } from "@/components/shared/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LoginIcon, UserAddIcon } from "@/components/icons/islamic-icons";

interface SignupPromptProps {
  open: boolean;
  onClose: () => void;
}

export function SignupPrompt({ open, onClose }: SignupPromptProps) {
  const t = useTranslations("prompt");
  const tAuth = useTranslations("auth");

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 pt-2">
          <Button asChild size="lg">
            <Link href="/sign-up" onClick={onClose}>
              <UserAddIcon size={20} />
              {tAuth("signup")}
            </Link>
          </Button>
          <Button variant="outline" asChild size="lg">
            <Link href="/sign-in" onClick={onClose}>
              <LoginIcon size={20} />
              {tAuth("login")}
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("continueBrowsing")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
