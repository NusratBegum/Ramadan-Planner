import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * Magic UI "Bento Grid" (MIT, magicui.design), in the app's colours. Its hover lift is left out: a card that is not
 * a link must not look like one.
 */
export function BentoGrid({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cn("grid grid-cols-[minmax(0,1fr)] gap-4 regular:grid-cols-3 regular:gap-6", className)} {...props} />
}

export function BentoCard({
  icon,
  name,
  description,
  background,
  className,
  children,
  ...props
}: Omit<ComponentProps<"li">, "children"> & {
  icon: ReactNode
  name: string
  description: string
  /** Decoration behind the text. */
  background?: ReactNode
  children?: ReactNode
}) {
  return (
    <li className={cn("relative isolate flex flex-col gap-3 overflow-hidden rounded-rp-xl bg-rp-surface p-6 regular:p-8", className)} {...props}>
      {background}
      {icon}
      <h3 className="rp-headline mt-auto text-rp-ink regular:rp-h2">{name}</h3>
      <p className="rp-body max-w-[35em] text-rp-muted">{description}</p>
      {children}
    </li>
  )
}
