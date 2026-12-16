import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { STATUSES, spring, tap, statusDot, statusTone, statusChipOn, statusShort, ts, hmuaOf, hmuaLabel, hmuaTone, type Status, type Pipe, type Entry } from '../lib'

export function HmuaBadge({ e }: { e: Entry }) { const l = hmuaLabel(e); return l ? <span data-hmua={hmuaOf(e)} title={e.hmua_note || undefined}><Tag tone={hmuaTone(e)}>{l}</Tag></span> : null }

// Collapsed current-status pill; tap expands the full chip set, tap again or a click outside collapses it.
export function StatusPill({ id, name, status, onSet }: { id: string; name: string; status: Status; onSet: (id: string, v: Status) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (ev: PointerEvent) => { if (ref.current && !ref.current.contains(ev.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [open])
  return (
    <div ref={ref} className="relative shrink-0" onClick={ev => ev.stopPropagation()}>
      <motion.button type="button" whileTap={{ scale: 0.94 }} data-testid="status-pill" aria-expanded={open} aria-label={'Status: ' + statusShort[status] + ' for ' + name}
        onClick={() => setOpen(o => !o)}
        className={'min-h-8 text-[12px] font-medium rounded-full px-2.5 py-1 inline-flex items-center gap-1.5 ' + statusTone[status]}>
        <span className={'w-1.5 h-1.5 rounded-full ' + statusDot[status]} />{statusShort[status]}
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div role="group" aria-label={'Status for ' + name} initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -4 }} transition={spring}
            className="absolute z-20 right-0 top-full mt-1.5 p-1.5 rounded-2xl bg-surface border border-line shadow-lg flex flex-wrap gap-1 w-max max-w-[220px]" style={{ boxShadow: 'var(--shadow-card-hover)' }}>
            {STATUSES.map(s => {
              const on = s === status
              return <motion.button key={s} type="button" whileTap={{ scale: 0.92 }} data-st={s} data-testid="status-chip" aria-pressed={on} aria-label={statusShort[s] + ' for ' + name}
                onClick={() => { if (!on) { tap(); onSet(id, s) }; setOpen(false) }}
                className={'shrink-0 rounded-full border font-medium whitespace-nowrap min-h-8 px-2.5 text-[11.5px] inline-flex items-center gap-1 transition-colors ' + (on ? statusChipOn[s] + ' shadow-sm' : 'bg-surface text-muted border-line hover:border-clay/60')}>
                {on ? <span aria-hidden>✓</span> : <span aria-hidden className={'w-1.5 h-1.5 rounded-full ' + statusDot[s]} />}{statusShort[s]}
              </motion.button>
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Always-visible one-tap segmented row of all 6 statuses (wraps to 2 rows on narrow cards). v11.1c
export function StatusRow({ id, name, status, onSet }: { id: string; name: string; status: Status; onSet: (id: string, v: Status) => void }) {
  return (
    <div role="group" aria-label={'Status for ' + name} data-chips={id} onClick={ev => ev.stopPropagation()} onPointerDown={ev => ev.stopPropagation()} className="flex flex-wrap gap-1.5 pt-2.5 border-t border-line/70">
      {STATUSES.map(s => {
        const on = s === status
        return <motion.button key={s} type="button" whileTap={{ scale: 0.92 }} data-st={s} data-testid="status-chip" aria-pressed={on} aria-label={statusShort[s] + ' for ' + name}
          onClick={ev => { ev.stopPropagation(); if (!on) { tap(); onSet(id, s) } }}
          className={'shrink-0 rounded-full border font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors min-h-9 px-2.5 text-[12px] ' + (on ? statusChipOn[s] + ' shadow-sm' : 'bg-surface text-muted border-line hover:border-clay/60')}>
          {on ? <span aria-hidden>✓</span> : <span aria-hidden className={'w-1.5 h-1.5 rounded-full ' + statusDot[s]} />}{statusShort[s]}
        </motion.button>
      })}
    </div>
  )
}

export function StatusChips({ id, name, status, onSet, size = 'md' }: { id: string; name: string; status: Status; onSet: (id: string, v: Status) => void; size?: 'sm' | 'md' }) {
  return (
    <div role="group" aria-label={'Status for ' + name} data-chips={id} onClick={ev => ev.stopPropagation()} className={'flex gap-1.5 ' + (size === 'sm' ? 'flex-wrap' : 'overflow-x-auto no-scrollbar snap-row -mx-1 px-1')}>
      {STATUSES.map(s => {
        const on = s === status
        return <motion.button key={s} type="button" whileTap={{ scale: 0.92 }} data-st={s} data-testid="status-chip" aria-pressed={on} aria-label={statusShort[s] + ' for ' + name} onClick={ev => { ev.stopPropagation(); if (!on) { tap(); onSet(id, s) } }}
          className={'shrink-0 rounded-full border font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors ' + (size === 'sm' ? 'min-h-9 px-2.5 text-[12px]' : 'min-h-10 px-3 text-[12.5px]') + ' ' + (on ? statusChipOn[s] + ' shadow-sm' : 'bg-surface text-muted border-line hover:border-clay/60')}>
          {on ? <span aria-hidden>✓</span> : <span aria-hidden className={'w-1.5 h-1.5 rounded-full ' + statusDot[s]} />}{statusShort[s]}
        </motion.button>
      })}
    </div>
  )
}

export function NoteBox({ id, pipe, rows = 2, compact }: { id: string; pipe: Pipe; rows?: number; compact?: boolean }) {
  const v = pipe.note(id)
  const at = pipe.at(id)
  const ns = pipe.noteState(id)
  return (
    <div onClick={ev => ev.stopPropagation()} className="w-full">
      <textarea data-note={id} data-testid="note" value={v} rows={rows} onChange={ev => pipe.setNote(id, ev.target.value)} placeholder={compact ? 'Note: quote, slot, deposit…' : 'Note: quote, slot, deposit, who you spoke to…'}
        className="w-full resize-y rounded-2xl bg-surface-2/70 border border-line px-3 py-2 text-[14px] leading-snug outline-none focus:border-clay focus:bg-surface transition" />
      <div className="mt-1 flex items-center justify-between text-[11.5px] text-muted gap-2">
        <span data-updated={id}>{at ? 'Updated ' + ts(at) : 'Not updated yet'}</span>
        <AnimatePresence mode="wait">
          {ns === 'saving' && <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted">Saving…</motion.span>}
          {ns === 'saved' && <motion.span key="saved" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-ok-ink font-semibold" data-savedtick={id} data-testid="saved-tick">Saved ✓</motion.span>}
          {ns === 'error' && (
            <motion.span key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1.5 text-err-ink font-semibold" data-testid="save-error">
              Error
              <button type="button" onClick={ev => { ev.stopPropagation(); pipe.retryNote(id) }} className="underline decoration-dotted underline-offset-2">Retry</button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function Chip({ on, children, onClick, count }: { on?: boolean; children: React.ReactNode; onClick: () => void; count?: number }) {
  return <motion.button type="button" whileTap={{ scale: 0.94 }} transition={spring} onClick={onClick} aria-pressed={!!on}
    className={'shrink-0 min-h-11 px-4 rounded-full text-[14px] font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ' + (on ? 'bg-ink text-bone border-ink shadow-sm' : 'bg-surface/80 text-ink/85 border-line hover:border-clay/60')}>
    {children}{count !== undefined && <span className={'text-[11px] tabular-nums rounded-full px-1.5 ' + (on ? 'bg-surface/15' : 'bg-surface-2 text-muted')}>{count}</span>}
  </motion.button>
}
export function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) { return <span className={'rounded-full px-2.5 py-1 text-[11.5px] font-medium ' + (tone || 'bg-surface-2 text-muted')}>{children}</span> }
export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="text-[12px] uppercase tracking-wider text-muted mb-2">{title}</div><div className="flex gap-2 overflow-x-auto no-scrollbar snap-row -mx-1 px-1">{children}</div></div>
}
