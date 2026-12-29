import type { ComponentType } from "react";
import { CheckIcon, type IconProps } from "@/components/icons/islamic-icons";
import { cn } from "@/lib/utils";

// Apart from landing-page.tsx: the other site pages use these, and must not download the home page (and Motion) with them.
type Icon = ComponentType<IconProps> | ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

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
