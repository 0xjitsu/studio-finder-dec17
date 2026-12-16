import { motion } from 'motion/react'

export function Hero() {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="mt-6 sm:mt-9 pb-5">
      <div className="kicker">Thu 17 Dec · 1–10 PM · Shoot day</div>
      <h1 className="mt-2 font-serif leading-[0.95] tracking-tight text-ink" style={{ fontSize: 'clamp(2.75rem, 8vw, 7rem)' }}>
        Portrait &amp; full-body
        <br />
        <span className="italic text-clay">shortlist.</span>
      </h1>
      <div className="mt-5 eyebrow-hairline w-full" />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted">
        <span>Near St. Luke's BGC · nothing sent automatically</span>
        <span className="hidden sm:inline">·</span>
        <span className="inline-flex items-center gap-2.5">
          <span><b className="text-ink">1</b> Pick</span>
          <span className="opacity-50">→</span>
          <span><b className="text-ink">2</b> Copy</span>
          <span className="opacity-50">→</span>
          <span><b className="text-ink">3</b> Send &amp; mark</span>
        </span>
      </div>
    </motion.section>
  )
}
