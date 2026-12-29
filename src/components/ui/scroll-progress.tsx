import { m, useScroll } from "motion/react"

import { cn } from "@/lib/utils"

/** How far down the page the reader is. Magic UI "Scroll Progress" (MIT, magicui.design), in the app's colours. */
export function ScrollProgress({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll()
  return (
    <m.div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-rp-accent", className)}
      style={{ scaleX: scrollYProgress }}
    />
  )
}
