import { motion } from 'motion/react'

export function Hero() {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="pt-8 sm:pt-14 pb-8 sm:pb-10">
      <div className="kicker">Thu 17 Dec · 1–10 PM · Near St. Luke's BGC</div>
      <h1 className="mt-3 font-serif leading-[0.95] tracking-tight text-ink" style={{ fontSize: 'clamp(2.75rem, 8vw, 7rem)' }}>
        Portrait &amp; full-body
        <br />
        <span className="italic text-clay">shortlist.</span>
      </h1>
    </motion.section>
  )
}
