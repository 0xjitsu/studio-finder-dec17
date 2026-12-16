import type { CSSProperties } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  STATUSES, EASE_LUX, useDesktop, setDesktopFlag, bestAct, actTone, isArtist, isBespoke,
  short, priceShort, priceParts, statusDot, kmLabel, hmuaLabel, hmuaOf, initials, plateHue,
  type Entry, type Status, type Pipe, type Send,
} from '../lib'
import { StatusRow, NoteBox, Tag } from './ui'

function Plate({ e, i, small }: { e: Entry; i: number; small?: boolean }) {
  return (
    <div className={'plate w-full h-full grid place-items-center text-center ' + (small ? '' : 'p-6')} style={{ '--plate-hue': plateHue(e, i) } as CSSProperties}>
      <div className="plate-grain" aria-hidden />
      <div className="relative font-serif leading-none text-[#f3ece1]/90" style={{ fontSize: small ? '15px' : '58px' }}>{initials(e.name)}</div>
    </div>
  )
}

export function Card({ e, i, status, pipe, onOpen, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onCopy: () => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  const best = bestAct(e)
  const price = priceParts(e)
  const quietTags = [
    isArtist(e) && { tone: 'bg-blush text-clay', label: 'Artist-led' },
    isBespoke(e) && { tone: 'bg-accent2-tint text-accent2-ink', label: 'All-in bespoke' },
    hmuaOf(e) === 'included' && { tone: 'bg-hmua-tint text-hmua-ink', label: hmuaLabel(e) },
  ].filter(Boolean).slice(0, 2) as { tone: string; label: string }[]
  return (
    <motion.article layout layoutId={'card-' + e.id} data-testid="card"
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.9, delay: Math.min(i, 9) * 0.06, ease: EASE_LUX }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      onClick={onOpen} className="group card-surface cursor-pointer overflow-hidden rounded-[26px] bg-surface border border-line flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden corner-marks">
        {e.imgs[0] ? <img src={e.imgs[0]} alt={e.name + ' (photo from their own site)'} loading="lazy" decoding="async" className="card-img-zoom w-full h-full object-cover" />
          : <Plate e={e} i={i} />}
        <span className="absolute top-3 left-3 bg-surface/95 backdrop-blur text-[12px] font-semibold rounded-full px-2.5 py-1 shadow-sm font-serif">#{e.order}</span>
        <motion.button whileTap={{ scale: 0.9 }} onClick={ev => { ev.stopPropagation(); onSend(e, best) }} title={'Send via ' + best.label} aria-label={'Send via ' + best.label + ' to ' + e.name}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface/95 backdrop-blur text-ink grid place-items-center shadow-sm text-[15px]">↗</motion.button>
        <div className="absolute inset-x-0 bottom-0 pt-12 pb-3 px-3.5" style={{ background: 'linear-gradient(to top, color-mix(in oklab, var(--plate-hue, var(--accent)) 35%, black 58%), transparent)' }}>
          <div className="font-serif text-[#f3ece1] leading-tight tracking-tight truncate" style={{ fontSize: desktop ? '26px' : '22px' }}>{short(e.name)}</div>
          <div className="mt-0.5 text-[10.5px] uppercase tracking-widest text-[#f3ece1]/85 truncate">{(e.area === 'Any' ? 'Any area' : e.area) + ' · ' + kmLabel(e)}</div>
        </div>
      </div>
      <div className="p-3.5 sm:p-4 flex items-center gap-2">
        <div className="font-serif leading-none tracking-tight shrink-0" style={{ fontSize: price.label === 'Rate on request' ? '19px' : '24px' }}>{price.big}</div>
        <div className="flex flex-wrap gap-1 min-w-0">{quietTags.map(t => <Tag key={t.label} tone={t.tone}>{t.label}</Tag>)}</div>
        <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-ok-ink font-semibold shrink-0" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</motion.span>}</AnimatePresence>
      </div>
      <div className="px-3.5 sm:px-4 pb-3"><StatusRow id={e.id} name={e.name} status={status} onSet={pipe.set} /></div>
      {desktop && <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 -mt-1" onClick={ev => ev.stopPropagation()}><NoteBox id={e.id} pipe={pipe} compact rows={1} /></div>}
    </motion.article>
  )
}

export function ListRow({ e, i, status, pipe, onOpen, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  const best = bestAct(e)
  const next: Status | null = status === 'To contact' ? 'Messaged' : status === 'Messaged' ? 'Replied' : status === 'Replied' ? 'Quoted' : status === 'Quoted' ? 'Booked' : null
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.25, delay: Math.min(i, 12) * 0.015 } }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
      data-row={e.id} className="card-surface rounded-[22px] bg-surface border border-line p-2.5 sm:p-3">
      <div className="flex items-center gap-3">
        <button onClick={onOpen} className="relative shrink-0 w-12 rounded-xl overflow-hidden corner-marks" aria-label={'Open ' + e.name} style={{ height: '60px' }}>
          {e.imgs[0] ? <img src={e.imgs[0]} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <Plate e={e} i={i} small />}
        </button>
        <button onClick={onOpen} className="flex-1 min-w-0 text-left">
          <div className="truncate font-serif text-[17px] leading-tight"><span className="text-muted tabular-nums mr-1.5 font-sans text-[13px]">{e.order}</span>{short(e.name)}</div>
          <div className="truncate text-[12px] text-muted mt-0.5">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}{hmuaLabel(e) ? ' · ' + hmuaLabel(e) : ''}{pipe.note(e.id) ? ' · Note: ' + pipe.note(e.id) : ''}</div>
        </button>
        <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-ok-ink font-semibold shrink-0" data-savedtick={e.id} data-testid="saved-tick">✓</motion.span>}</AnimatePresence>
        {status === 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => onSend(e, best)} title={best.hint} aria-label={'Send via ' + best.label + ' to ' + e.name} className={'shrink-0 h-10 px-3 rounded-full text-[13px] font-semibold ' + actTone(best)}>Send</motion.button>}
        {next && status !== 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => pipe.set(e.id, next)} className="shrink-0 h-10 px-3 rounded-full bg-ink text-bone text-[13px] font-semibold" aria-label={'Move ' + e.name + ' to ' + next}>→ {next}</motion.button>}
      </div>
      <div className="mt-2 px-1"><StatusRow id={e.id} name={e.name} status={status} onSet={pipe.set} /></div>
      <details className="mt-1.5 group/n" onClick={ev => ev.stopPropagation()}>
        <summary className="cursor-pointer list-none min-h-8 flex items-center gap-1.5 text-[12.5px] text-muted"><span className="transition group-open/n:rotate-90">›</span>{pipe.note(e.id) ? <span className="truncate text-ink/85">Note: {pipe.note(e.id)}</span> : <span>Add note (quote, slot, deposit)</span>}</summary>
        <div className="pt-1.5"><NoteBox id={e.id} pipe={pipe} compact /></div>
      </details>
    </motion.div>
  )
}

export function Board({ list, st, pipe, onOpen, onSend }: { list: Entry[]; st: (id: string) => Status; pipe: Pipe; onOpen: (e: Entry) => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  return (
    <div className="flex gap-3 overflow-x-auto no-scrollbar snap-row pb-3 -mx-4 px-4" data-boardview>
      {STATUSES.map(col => {
        const items = list.filter(e => st(e.id) === col)
        return (
          <div key={col} className="snap-start shrink-0 w-[78vw] sm:w-[260px] rounded-[24px] bg-surface/60 border border-line p-2.5" data-col={col}>
            <div className="flex items-center justify-between px-1.5 py-1"><div className="flex items-center gap-1.5 text-[13px] font-semibold"><span className={'w-2 h-2 rounded-full ' + statusDot[col]} />{col}</div><span className="text-[12px] tabular-nums text-muted">{items.length}</span></div>
            <div className="mt-1.5 grid gap-2 min-h-[60px]">
              <AnimatePresence mode="popLayout" initial={false}>
                {items.map((e, bi) => {
                  const cur = st(e.id); const k = STATUSES.indexOf(cur)
                  const fwd: Status | null = cur === 'Not a fit' ? null : (STATUSES[k + 1] && STATUSES[k + 1] !== 'Not a fit' ? STATUSES[k + 1] : null)
                  return (
                    <motion.div layout key={e.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }} className="card-surface rounded-2xl bg-surface border border-line p-2.5 flex gap-2.5" data-bcard={e.id}>
                      <button onClick={() => onOpen(e)} className="relative shrink-0 w-10 rounded-lg overflow-hidden corner-marks" aria-label={'Open ' + e.name} style={{ height: '50px' }}>
                        {e.imgs[0] ? <img src={e.imgs[0]} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <Plate e={e} i={bi} small />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <button onClick={() => onOpen(e)} className="w-full text-left"><div className="font-serif text-[14.5px] leading-tight truncate"><span className="text-muted tabular-nums mr-1 font-sans text-[11.5px]">{e.order}</span>{short(e.name)}</div><div className="text-[12px] text-muted mt-0.5 truncate">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}</div></button>
                        {pipe.note(e.id) && <div className="mt-1.5 text-[12px] text-muted bg-surface-2/70 rounded-xl px-2 py-1 line-clamp-2">Note: {pipe.note(e.id)}</div>}
                        <div className="mt-2"><StatusRow id={e.id} name={e.name} status={cur} onSet={pipe.set} /></div>
                        <div className="mt-1.5 flex items-center gap-1.5 empty:hidden">
                          {cur === 'To contact' && <button onClick={() => onSend(e, bestAct(e))} className={'h-9 px-3 rounded-full text-[12.5px] font-semibold ' + actTone(bestAct(e))}>Send</button>}
                          {fwd && <button onClick={() => pipe.set(e.id, fwd)} className="h-9 px-3 rounded-full bg-ink text-bone text-[12.5px] font-semibold">→ {fwd}</button>}
                          {cur !== 'Not a fit' && cur !== 'Booked' && <button onClick={() => pipe.set(e.id, 'Not a fit')} className="h-9 px-2.5 rounded-full border border-line text-[12.5px] text-muted">Not a fit</button>}
                          {pipe.justSaved(e.id) && <span className="text-[11.5px] text-ok-ink font-semibold ml-auto" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</span>}
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {items.length === 0 && <div className="text-[12px] text-muted px-1.5 py-3">Empty</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
