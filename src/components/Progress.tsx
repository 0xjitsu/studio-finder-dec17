import { motion } from 'motion/react'
import { STATUSES, spring, statusDot, statusBar, short, type Status, type Entry } from '../lib'

type SyncState = 'loading' | 'synced' | 'saving' | 'saved' | 'retrying' | 'offline'

export function Progress({ data, counts, contacted, replied, stFilter, setStFilter, syncState, hasSupabase, nextUp, onOpenNext }: {
  data: Entry[]; counts: readonly (readonly [Status, number])[]; contacted: number; replied: number
  stFilter: 'All' | Status; setStFilter: (s: 'All' | Status) => void
  syncState: SyncState; hasSupabase: boolean
  nextUp: Entry | undefined; onOpenNext: () => void
}) {
  return (
    <section className="mt-4 sm:mt-6 rounded-[24px] bg-surface/75 border border-line p-3 sm:p-4 shadow-sm" data-board>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <div className="text-[12px] uppercase tracking-[0.16em] text-clay font-semibold">Outreach progress</div>
        <div className="text-[13px] text-muted tabular-nums" data-progress><b className="text-ink text-[15px]">{contacted}/{data.length}</b> contacted · {replied} replied+</div>
      </div>
      <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
        {STATUSES.map(sx => counts.find(c => c[0] === sx)![1] > 0 && <motion.div key={sx} layout className={statusBar[sx]} initial={false} animate={{ width: (counts.find(c => c[0] === sx)![1] / data.length * 100) + '%' }} transition={spring} />)}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar snap-row -mx-1 px-1 pb-0.5" role="tablist" aria-label="Filter by status">
        <motion.button whileTap={{ scale: 0.95 }} role="tab" aria-selected={stFilter === 'All'} onClick={() => setStFilter('All')} className={'shrink-0 min-w-[72px] min-h-11 rounded-2xl px-3.5 py-2 text-left border transition-colors ' + (stFilter === 'All' ? 'border-ink bg-surface' : 'border-line bg-surface/60')}>
          <div className="text-[12px] text-muted">All</div><div className="text-2xl font-semibold tabular-nums leading-tight">{data.length}</div>
        </motion.button>
        {counts.map(([s, n]) => (
          <motion.button whileTap={{ scale: 0.95 }} key={s} onClick={() => setStFilter(stFilter === s ? 'All' : s)} className={'shrink-0 min-w-[92px] min-h-11 rounded-2xl px-3.5 py-2.5 text-left border transition-colors ' + (stFilter === s ? 'border-ink bg-surface' : 'border-line bg-surface/60')}>
            <div className="flex items-center gap-1.5 text-[12px] text-muted"><span className={'w-2 h-2 rounded-full ' + statusDot[s]} />{s}</div>
            <div className="text-2xl font-semibold tabular-nums leading-tight">{n}</div>
          </motion.button>
        ))}
      </div>
      <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-surface/70 border border-line px-3 py-1.5 text-[12.5px] text-muted" role="status" aria-live="polite" data-sync={syncState}>
        <span className={'w-2 h-2 rounded-full ' + (syncState === 'saved' || syncState === 'synced' ? 'bg-ok' : syncState === 'offline' ? 'bg-err' : 'bg-warn animate-pulse')} />
        {{ loading: 'Loading synced statuses…', synced: 'Synced across your devices ✓', saving: 'Saving…', saved: 'Saved ✓', retrying: 'Retrying…', offline: hasSupabase ? 'Offline: saved on this device, will sync when back online' : 'Saved on this device only' }[syncState]}
      </div>
      {nextUp && <button onClick={onOpenNext} className="mt-3 w-full sm:w-auto min-h-12 rounded-2xl bg-ink text-bone px-5 text-left flex items-center justify-between gap-4"><span className="text-[14px]"><span className="text-bone/80">Next to contact · </span>#{nextUp.order} {short(nextUp.name)}</span><span>→</span></button>}
    </section>
  )
}
