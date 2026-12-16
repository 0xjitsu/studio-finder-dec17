import { motion } from 'motion/react'
import { STATUSES, spring, statusDot, statusBar, type Status, type Entry } from '../lib'

type SyncState = 'loading' | 'synced' | 'saving' | 'saved' | 'retrying' | 'offline'

// v12: slim progress strip. Counts double as status filters; sync state is a quiet dot (label for screen readers / hover).
export function Progress({ data, counts, contacted, stFilter, setStFilter, syncState, hasSupabase }: {
  data: Entry[]; counts: readonly (readonly [Status, number])[]; contacted: number; replied: number; stFilter: 'All' | Status; setStFilter: (s: 'All' | Status) => void
  syncState: SyncState; hasSupabase: boolean; nextUp: Entry | undefined; onOpenNext: () => void
}) {
  const syncLabel = { loading: 'Loading synced statuses', synced: 'Synced across your devices', saving: 'Saving', saved: 'Saved', retrying: 'Retrying sync', offline: hasSupabase ? 'Offline: saved on this device, will sync when back online' : 'Saved on this device only' }[syncState]
  const cell = (on: boolean) => 'shrink-0 min-h-11 px-3 sm:px-4 rounded-full border inline-flex items-center gap-2 transition-colors ' + (on ? 'border-ink bg-ink text-bone' : 'border-line bg-surface/60 text-ink hover:border-clay/60')
  return (
    <section className="pb-6 sm:pb-8" data-board aria-label="Outreach progress">
      <div className="flex items-center gap-3">
        <div className="flex h-1 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          {STATUSES.map(sx => counts.find(c => c[0] === sx)![1] > 0 && <motion.div key={sx} layout className={statusBar[sx]} initial={false} animate={{ width: (counts.find(c => c[0] === sx)![1] / data.length * 100) + '%' }} transition={spring} />)}
        </div>
        <span className="text-[12px] tabular-nums text-muted whitespace-nowrap" data-progress><b className="text-ink font-medium">{contacted}</b> of {data.length} contacted</span>
        <span role="status" aria-live="polite" data-sync={syncState} title={syncLabel} aria-label={syncLabel}
          className={'w-2 h-2 rounded-full shrink-0 ' + (syncState === 'saved' || syncState === 'synced' ? 'bg-ok' : syncState === 'offline' ? 'bg-err' : 'bg-warn animate-pulse')} />
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar snap-row -mx-4 px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter by status">
        <motion.button whileTap={{ scale: 0.95 }} role="tab" aria-selected={stFilter === 'All'} onClick={() => setStFilter('All')} className={cell(stFilter === 'All')}>
          <span className="text-[13px]">All</span><span className="font-serif text-[18px] tabular-nums leading-none">{data.length}</span>
        </motion.button>
        {counts.map(([s, n]) => (
          <motion.button whileTap={{ scale: 0.95 }} role="tab" aria-selected={stFilter === s} key={s} onClick={() => setStFilter(stFilter === s ? 'All' : s)} className={cell(stFilter === s)}>
            <span aria-hidden className={'w-1.5 h-1.5 rounded-full ' + statusDot[s]} />
            <span className="text-[13px] whitespace-nowrap">{s}</span><span className="font-serif text-[18px] tabular-nums leading-none">{n}</span>
          </motion.button>
        ))}
      </div>
    </section>
  )
}
