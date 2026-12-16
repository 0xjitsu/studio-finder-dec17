import { motion } from 'motion/react'

export function Hero() {
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }} className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted">
      <span className="text-clay font-semibold tracking-wide uppercase text-[11px]">Thu 17 Dec · 1–10 PM</span>
      <span className="hidden sm:inline">·</span>
      <span>Near St. Luke's BGC · under ₱50k · nothing sent automatically</span>
      <span className="hidden sm:inline">·</span>
      <span className="inline-flex items-center gap-2.5">
        <span><b className="text-ink">1</b> Pick</span>
        <span className="opacity-50">→</span>
        <span><b className="text-ink">2</b> Copy</span>
        <span className="opacity-50">→</span>
        <span><b className="text-ink">3</b> Send &amp; mark</span>
      </span>
    </motion.section>
  )
}
