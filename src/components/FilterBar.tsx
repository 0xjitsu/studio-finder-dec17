import { motion, AnimatePresence } from 'motion/react'
import { AREAS, TYPES, STATUSES, PRESETS, BUDGET_STEPS, type Preset, type Status, type BudgetId } from '../lib'
import { Chip, Group } from './ui'

export interface FilterState {
  preset: string[]; togglePreset: (id: string) => void; presetCount: (p: Preset) => number
  areas: string[]; setAreas: (fn: (s: string[]) => string[]) => void; areaCount: (a: string) => number
  sort: 'priority' | 'price' | 'distance' | 'az'; setSort: (s: 'priority' | 'price' | 'distance' | 'az') => void
  type: string; setType: (t: string) => void
  budget: BudgetId; setBudget: (b: BudgetId) => void
  stFilter: 'All' | Status; setStFilter: (s: 'All' | Status) => void
  advanced: number; active: number; reset: () => void; listLength: number
}

export function BudgetChips({ budget, setBudget }: Pick<FilterState, 'budget' | 'setBudget'>) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Budget">
      <span className="hidden sm:inline text-[11px] uppercase tracking-wider text-muted shrink-0 mr-0.5">Budget</span>
      {BUDGET_STEPS.map(b => (
        <button key={b.id} type="button" data-testid="budget-chip" data-budget={b.id} aria-pressed={budget === b.id} onClick={() => setBudget(b.id)}
          className={'shrink-0 min-h-9 px-3 rounded-full text-[13px] font-medium border transition-colors ' + (budget === b.id ? 'bg-ink text-bone border-ink' : 'bg-surface/80 text-ink/85 border-line hover:border-clay/60')}>
          {b.label}
        </button>
      ))}
    </div>
  )
}

function SortSelect({ sort, setSort }: Pick<FilterState, 'sort' | 'setSort'>) {
  return (
    <label className="shrink-0 flex items-center">
      <span className="sr-only">Sort</span>
      <select value={sort} onChange={e => setSort(e.target.value as FilterState['sort'])} aria-label="Sort" className="h-9 rounded-full border border-line bg-surface px-3 text-ink text-[13px] font-medium">
        <option value="priority">Sort: Priority</option><option value="distance">Sort: Nearest</option><option value="price">Sort: Cheapest</option><option value="az">Sort: A–Z</option>
      </select>
    </label>
  )
}

function AdvancedPanel(f: FilterState) {
  return (
    <div className="rounded-3xl bg-surface border border-line p-4 space-y-4 shadow-sm">
      <Group title="Type"><Chip on={!f.type} onClick={() => f.setType('')}>Any</Chip>{TYPES.map(t => <Chip key={t.id} on={f.type === t.id} onClick={() => f.setType(f.type === t.id ? '' : t.id)}>{t.label}</Chip>)}</Group>
      <Group title="Status">{(['All', ...STATUSES] as const).map(s => <Chip key={s} on={f.stFilter === s} onClick={() => f.setStFilter(s)}>{s}</Chip>)}</Group>
    </div>
  )
}

export function FilterBar({ f, morePanel, setMorePanel, onOpenSheet }: { f: FilterState; morePanel: boolean; setMorePanel: (b: boolean) => void; onOpenSheet: () => void }) {
  return (
    <div className="max-w-6xl mx-auto px-4">
      <div className="flex items-center gap-2 py-2.5" data-areabar>
        <span className="hidden sm:inline text-[11px] uppercase tracking-wider text-muted shrink-0">Area</span>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1" role="group" aria-label="Filter by area">
          <button data-area="All" aria-pressed={!f.areas.length} onClick={() => f.setAreas(() => [])} className={'shrink-0 min-h-9 px-3 rounded-full text-[13px] font-medium border transition-colors ' + (!f.areas.length ? 'bg-clay text-white border-clay' : 'bg-surface/80 text-ink/85 border-line')}>All areas</button>
          {AREAS.map(a => <button key={a} data-area={a} aria-pressed={f.areas.includes(a)} onClick={() => f.setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])}
            className={'shrink-0 min-h-9 px-3 rounded-full text-[13px] font-medium border transition-colors inline-flex items-center gap-1.5 ' + (f.areas.includes(a) ? 'bg-clay text-white border-clay' : 'bg-surface/80 text-ink/85 border-line')}>
            {a}<span className={'text-[11px] tabular-nums rounded-full px-1.5 ' + (f.areas.includes(a) ? 'bg-surface/20' : 'bg-surface-2 text-muted')}>{f.areaCount(a)}</span></button>)}
        </div>
        <motion.button whileTap={{ scale: 0.94 }} data-testid="filters-button" onClick={onOpenSheet} aria-haspopup="dialog" className={'md:hidden relative shrink-0 h-9 px-3.5 rounded-full border text-[13px] font-medium flex items-center gap-1.5 ' + (f.advanced || f.preset.length ? 'bg-ink text-bone border-ink' : 'bg-surface border-line')}>
          <span aria-hidden>⚙︎</span>Filters
          {(f.advanced + f.preset.length) > 0 && <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-clay text-white text-[11px] grid place-items-center">{f.advanced + f.preset.length}</span>}
        </motion.button>
      </div>

      <div className="hidden md:block pb-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <BudgetChips budget={f.budget} setBudget={f.setBudget} />
          <div className="w-px self-stretch bg-line shrink-0" aria-hidden />
          <div className="flex gap-2 overflow-x-auto no-scrollbar snap-row flex-1 fade-mask">
            {PRESETS.map(p => <Chip key={p.id} on={f.preset.includes(p.id)} onClick={() => f.togglePreset(p.id)} count={f.presetCount(p)}><span aria-hidden>{p.icon}</span>{p.label}</Chip>)}
          </div>
          <SortSelect sort={f.sort} setSort={f.setSort} />
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => setMorePanel(!morePanel)} aria-expanded={morePanel} className={'shrink-0 h-11 px-4 rounded-2xl border text-sm font-medium flex items-center gap-2 ' + (morePanel || f.advanced ? 'bg-ink text-bone border-ink' : 'bg-surface border-line')}>
            <span aria-hidden>⚙︎</span>More{f.advanced > 0 && <span className="w-5 h-5 rounded-full bg-clay text-white text-[11px] grid place-items-center">{f.advanced}</span>}
          </motion.button>
          {f.active > 0 && <button onClick={f.reset} className="shrink-0 text-[14px] font-medium text-clay px-2">Clear all</button>}
        </div>
        <AnimatePresence initial={false}>
          {morePanel && (
            <motion.div key="panel" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
              <AdvancedPanel {...f} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export { AdvancedPanel, SortSelect }
