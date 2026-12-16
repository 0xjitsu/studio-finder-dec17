import { motion, AnimatePresence } from 'motion/react'
import {
  STATUSES, EASE_LUX, useDesktop, setDesktopFlag, bestAct, actions, actTone, isArtist, isBespoke,
  short, priceShort, priceParts, waHref, statusTone, statusDot, kmLabel, hmuaLabel, hmuaOf,
  type Entry, type Status, type Pipe, type Send,
} from '../lib'
import { StatusChips, NoteBox, Tag, HmuaBadge } from './ui'

export function Card({ e, i, status, pipe, onOpen, onCopy, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onCopy: () => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  const best = bestAct(e)
  const quick = actions(e).filter(a => a.ch !== 'call' && a.ch !== best.ch && !((a.ch === 'viberchat' || a.ch === 'viber') && !desktop) && !(desktop && a.ch === 'viberchat')).slice(0, desktop ? 6 : 4)
  const price = priceParts(e)
  return (
    <motion.article layout layoutId={'card-' + e.id} data-testid="card"
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.9, delay: Math.min(i, 9) * 0.06, ease: EASE_LUX }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      onClick={onOpen} className="group card-surface cursor-pointer overflow-hidden rounded-[26px] bg-surface border border-line flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-sand to-blush corner-marks">
        {e.imgs[0] ? <img src={e.imgs[0]} alt={e.name + ' (photo from their own site)'} loading="lazy" decoding="async" className="card-img-zoom w-full h-full object-cover" />
          : <div className="w-full h-full grid place-items-center p-6 text-center"><div><div className="font-serif text-2xl text-ink/70 leading-tight">{short(e.name)}</div><div className="mt-2 text-[12px] uppercase tracking-widest text-ink/70">{isArtist(e) ? 'Artist-led' : e.kind}</div></div></div>}
        {e.imgs[0] && <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" />}
        <span className="absolute top-3 left-3 bg-surface/95 backdrop-blur text-[12px] font-semibold rounded-full px-2.5 py-1 shadow-sm font-serif">#{e.order}</span>
        <span className={'absolute top-3 right-3 text-[12px] font-medium rounded-full px-2.5 py-1 backdrop-blur flex items-center gap-1.5 shadow-sm ' + statusTone[status]}><span className={'w-1.5 h-1.5 rounded-full ' + statusDot[status]} />{status}</span>
        <span data-km={e.id} className={'absolute right-3 bottom-3 text-[12px] font-medium rounded-full px-2 py-0.5 ' + (e.imgs[0] ? 'text-white drop-shadow' : 'text-ink/75')}>{e.km !== undefined ? '≈ ' + e.km + ' km est.' : '— km'}</span>
      </div>
      <div className="p-4 sm:p-5 flex flex-col gap-2.5 flex-1">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="font-serif leading-none tracking-tight" style={{ fontSize: price.label === 'Rate on request' ? '22px' : '28px' }}>{price.big}</div>
            {price.label && <div className="mt-1 text-[10.5px] uppercase tracking-widest text-muted">{price.label}</div>}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {isArtist(e) && <Tag tone="bg-blush text-clay">Artist-led</Tag>}
          {isBespoke(e) && <Tag tone="bg-accent2-tint text-accent2-ink">All-in bespoke</Tag>}
          <HmuaBadge e={e} />
          <Tag>{e.area === 'Any' ? 'Any area' : e.area}</Tag><Tag>{e.kind}</Tag>
          {e.hmua_note && hmuaOf(e) !== 'unknown' && <p className="basis-full text-[12px] text-muted leading-snug line-clamp-2" data-hmuanote={e.id}>{e.hmua_note}</p>}
          {e.window === 'full' && <Tag tone="bg-ok-tint text-ok-ink">Open 1–10 PM</Tag>}
          {e.window === 'partial' && <Tag tone="bg-warn-tint text-warn-ink">{e.windowNote}</Tag>}
          {e.id === 'jb' && <Tag tone="bg-err-tint text-err-ink">Numbers unverified</Tag>}
        </div>
        <h3 className="font-serif text-[22px] leading-tight tracking-tight">{e.name}</h3>
        <p className="text-[14px] text-muted line-clamp-2 leading-relaxed">{e.what}</p>
        {isArtist(e) && e.pnum === undefined && <p className="text-[12.5px] text-clay">Rates not published: inquire via site / agency.</p>}
        <div className="mt-auto pt-2 flex gap-2">
          <motion.button whileTap={{ scale: 0.96 }} onClick={ev => { ev.stopPropagation(); onCopy() }} className="flex-1 h-12 rounded-2xl bg-ink text-bone font-semibold text-[15px]">Copy message</motion.button>
          {e.mobile ? <motion.a whileTap={{ scale: 0.92 }} onClick={ev => { ev.stopPropagation(); onCopy() }} href={waHref(e)} target="_blank" rel="noopener noreferrer" className="h-12 w-12 rounded-2xl bg-wa text-white grid place-items-center text-[13px] font-semibold" aria-label={'WhatsApp ' + e.name}>WA</motion.a>
            : <button className="h-12 px-4 rounded-2xl border border-line text-ink/85 text-[14px] font-medium" onClick={ev => { ev.stopPropagation(); onOpen() }}>Details</button>}
        </div>
        <div className="pt-1" onClick={ev => ev.stopPropagation()}>
          <div className="text-[11px] uppercase tracking-wider text-muted mb-1.5">One-tap send · you press send</div>
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => onSend(e, best)} className={'w-full min-h-12 rounded-2xl px-4 flex items-center justify-between gap-2 font-semibold text-[15px] ' + actTone(best)}>
            <span className="truncate">Send via {best.label}</span><span className="text-[11px] font-medium opacity-80 shrink-0">{best.prefill ? 'ready to send' : 'copy + open'}</span>
          </motion.button>
          <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar snap-row">
            {quick.map(a => <motion.button key={a.ch} whileTap={{ scale: 0.94 }} onClick={() => onSend(e, a)} title={a.hint} className="shrink-0 min-h-11 px-3.5 rounded-full bg-surface-2 border border-line text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap">{a.label.replace('Viber: ', 'Viber ')}</motion.button>)}
          </div>
        </div>
        <div className="pt-2 mt-1 border-t border-line" onClick={ev => ev.stopPropagation()}>
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[11px] uppercase tracking-wider text-muted">Status · tap to change</div>
            <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-ok-ink font-semibold" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</motion.span>}</AnimatePresence>
          </div>
          <StatusChips id={e.id} name={e.name} status={status} onSet={pipe.set} />
          {desktop ? (
            <div className="mt-2.5">
              <div className="text-[11px] uppercase tracking-wider text-muted mb-1.5">Note</div>
              <NoteBox id={e.id} pipe={pipe} compact />
            </div>
          ) : (
            <details className="mt-2 group/n">
              <summary className="cursor-pointer list-none min-h-9 flex items-center gap-1.5 text-[12.5px] text-muted"><span className="transition group-open/n:rotate-90">›</span>{pipe.note(e.id) ? <span className="truncate text-ink/85">📝 {pipe.note(e.id)}</span> : <span>Add note (quote, slot, deposit)</span>}</summary>
              <div className="pt-1.5"><NoteBox id={e.id} pipe={pipe} compact /></div>
            </details>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export function ListRow({ e, i, status, pipe, onOpen, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  const best = bestAct(e)
  const next: Status | null = status === 'To contact' ? 'Messaged' : status === 'Messaged' ? 'Replied' : status === 'Replied' ? 'Quoted' : status === 'Quoted' ? 'Booked' : null
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.25, delay: Math.min(i, 12) * 0.015 } }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
      data-row={e.id} className="rounded-[22px] bg-surface border border-line p-3 sm:p-3.5 shadow-[0_1px_2px_rgba(0,0,0,.15)]">
      <div className="flex items-center gap-2.5">
        <span className={'w-2.5 h-2.5 rounded-full shrink-0 ' + statusDot[status]} aria-hidden />
        <button onClick={onOpen} className="flex-1 min-w-0 text-left">
          <div className="truncate font-semibold text-[15px]"><span className="text-muted tabular-nums mr-1.5">{e.order}</span>{short(e.name)}</div>
          <div className="truncate text-[12px] text-muted">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}{hmuaLabel(e) ? ' · ' + hmuaLabel(e) : ''} · <span className="font-medium text-muted">{status}</span>{pipe.note(e.id) ? ' · Note: ' + pipe.note(e.id) : ''}</div>
        </button>
        <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-ok-ink font-semibold shrink-0" data-savedtick={e.id} data-testid="saved-tick">✓</motion.span>}</AnimatePresence>
        {status === 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => onSend(e, best)} title={best.hint} aria-label={'Send via ' + best.label + ' to ' + e.name} className={'shrink-0 h-10 px-3 rounded-full text-[13px] font-semibold ' + actTone(best)}>Send</motion.button>}
        {next && status !== 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => pipe.set(e.id, next)} className="shrink-0 h-10 px-3 rounded-full bg-ink text-bone text-[13px] font-semibold" aria-label={'Move ' + e.name + ' to ' + next}>→ {next}</motion.button>}
      </div>
      <div className="mt-2.5"><StatusChips id={e.id} name={e.name} status={status} onSet={pipe.set} size="sm" /></div>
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
                {items.map(e => {
                  const cur = st(e.id); const k = STATUSES.indexOf(cur)
                  const fwd: Status | null = cur === 'Not a fit' ? null : (STATUSES[k + 1] && STATUSES[k + 1] !== 'Not a fit' ? STATUSES[k + 1] : null)
                  return (
                    <motion.div layout key={e.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }} className="rounded-2xl bg-surface border border-line p-3 shadow-sm" data-bcard={e.id}>
                      <button onClick={() => onOpen(e)} className="w-full text-left"><div className="font-semibold text-[14px] leading-tight"><span className="text-muted tabular-nums mr-1">{e.order}</span>{short(e.name)}</div><div className="text-[12px] text-muted mt-0.5">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}</div></button>
                      {pipe.note(e.id) && <div className="mt-1.5 text-[12px] text-muted bg-surface-2/70 rounded-xl px-2 py-1 line-clamp-2">Note: {pipe.note(e.id)}</div>}
                      <div className="mt-2 flex items-center gap-1.5">
                        {cur === 'To contact' && <button onClick={() => onSend(e, bestAct(e))} className={'h-9 px-3 rounded-full text-[12.5px] font-semibold ' + actTone(bestAct(e))}>Send</button>}
                        {fwd && <button onClick={() => pipe.set(e.id, fwd)} className="h-9 px-3 rounded-full bg-ink text-bone text-[12.5px] font-semibold">→ {fwd}</button>}
                        {cur !== 'Not a fit' && cur !== 'Booked' && <button onClick={() => pipe.set(e.id, 'Not a fit')} className="h-9 px-2.5 rounded-full border border-line text-[12.5px] text-muted">Not a fit</button>}
                        {pipe.justSaved(e.id) && <span className="text-[11.5px] text-ok-ink font-semibold ml-auto" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</span>}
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
