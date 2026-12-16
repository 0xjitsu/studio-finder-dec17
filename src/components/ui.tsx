import { motion, AnimatePresence } from 'motion/react'
import { STATUSES, spring, tap, statusDot, statusChipOn, statusShort, ts, hmuaOf, hmuaLabel, hmuaTone, type Status, type Pipe, type Entry } from '../lib'

export function HmuaBadge({ e }: { e: Entry }) { const l = hmuaLabel(e); return l ? <span data-hmua={hmuaOf(e)} title={e.hmua_note || undefined}><Tag tone={hmuaTone(e)}>{l}</Tag></span> : null }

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
