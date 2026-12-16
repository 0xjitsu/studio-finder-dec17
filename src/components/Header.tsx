import { motion } from 'motion/react'
import { tap, type Theme } from '../lib'
import PaletteSwitcher from './PaletteSwitcher'

export function Header({ q, setQ, theme, toggleTheme, scrolled }: { q: string; setQ: (v: string) => void; theme: Theme; toggleTheme: () => void; scrolled: boolean }) {
  return (
    <header className={'sticky top-0 z-30 transition-[background,box-shadow] duration-300 ' + (scrolled ? 'bg-bone/85 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,.2)]' : 'bg-transparent')} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="max-w-6xl mx-auto px-4 pt-3 pb-3 flex items-center gap-2">
        <div className="hidden md:flex items-center gap-2 shrink-0 pr-2"><span className="w-8 h-8 rounded-full bg-ink text-bone grid place-items-center text-sm">17</span><span className="font-serif text-lg">Shoot day</span></div>
        <label className="relative flex-1 min-w-0">
          <svg aria-hidden viewBox="0 0 20 20" className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4 4" strokeLinecap="round"/></svg>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search studios" inputMode="search" aria-label="Search"
            className="w-full h-12 pl-10 pr-10 rounded-2xl bg-surface border border-line text-[16px] outline-none focus:border-clay focus:ring-4 focus:ring-clay/10 transition shadow-sm" />
          {q && <button aria-label="Clear search" onClick={() => setQ('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center text-muted">×</button>}
        </label>
        <div className="shrink-0 flex px-1"><PaletteSwitcher /></div>
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => { tap(); toggleTheme() }} data-testid="theme-toggle" aria-pressed={theme === 'dark'} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="shrink-0 h-12 w-12 rounded-2xl border border-line bg-surface grid place-items-center text-base">
          {theme === 'dark' ? <svg aria-hidden viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5z" strokeLinejoin="round"/></svg> : <svg aria-hidden viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" strokeLinecap="round"/></svg>}
        </motion.button>
      </div>
    </header>
  )
}
