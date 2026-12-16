import { motion, AnimatePresence } from 'motion/react'
import { AREAS, TYPES, PRESETS, BUDGET_STEPS, spring, type Preset, type Status, type BudgetId, type View } from '../lib'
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

const pill = (on: boolean) => 'shrink-0 min-h-9 px-2.5 lg:px-3 rounded-full text-[13px] font-medium border transition-colors inline-flex items-center gap-1.5 ' + (on ? 'bg-ink text-bone border-ink' : 'bg-surface/80 text-ink/85 border-line hover:border-clay/60')
const MAIN_PRESETS = ['hmua']

export function BudgetChips({ budget, setBudget }: Pick<FilterState, 'budget' | 'setBudget'>) {
  return (
    <div className="flex flex-nowrap shrink-0 items-center gap-1.5" role="group" aria-label="Budget">
      {BUDGET_STEPS.map(b => (
        <button key={b.id} type="button" data-testid="budget-chip" data-budget={b.id} aria-pressed={budget === b.id} onClick={() => setBudget(b.id)} className={pill(budget === b.id)}>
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
      <select value={sort} onChange={e => setSort(e.target.value as FilterState['sort'])} aria-label="Sort" data-testid="sort" className="h-9 rounded-full border border-line bg-surface px-3 text-ink text-[13px] font-medium">
        <option value="priority">Priority</option><option value="distance">Nearest</option><option value="price">Cheapest</option><option value="az">A–Z</option>
      </select>
    </label>
  )
}

export function ViewSwitch({ view, setView }: { view: View; setView: (v: View) => void }) {
  return (
    <div className="shrink-0 inline-flex rounded-full bg-surface border border-line p-0.5" role="group" aria-label="View">
      {([['cards', 'Cards'], ['list', 'List'], ['board', 'Board']] as const).map(([v, l]) => (
        <button key={v} data-view={v} aria-pressed={view === v} onClick={() => setView(v)} className={'relative min-h-8 px-3 rounded-full text-[12.5px] font-medium transition-colors ' + (view === v ? 'text-bone' : 'text-muted')}>
          {view === v && <motion.span layoutId="viewpill" className="absolute inset-0 rounded-full bg-ink" transition={spring} />}
          <span className="relative">{l}</span>
        </button>))}
    </div>
  )
}

const MORE_PRESETS = PRESETS.filter(p => !MAIN_PRESETS.includes(p.id))
function AdvancedPanel(f: FilterState) {
  return (
    <div className="rounded-3xl bg-surface border border-line p-4 space-y-4 shadow-sm">
      {MORE_PRESETS.length > 0 && <Group title="More filters">{MORE_PRESETS.map(p => <Chip key={p.id} on={f.preset.includes(p.id)} onClick={() => f.togglePreset(p.id)} count={f.presetCount(p)}>{p.label}</Chip>)}</Group>}
      <Group title="Type"><Chip on={!f.type} onClick={() => f.setType('')}>Any</Chip>{TYPES.map(t => <Chip key={t.id} on={f.type === t.id} onClick={() => f.setType(f.type === t.id ? '' : t.id)}>{t.label}</Chip>)}</Group>
    </div>
  )
}


// v12: one filter bar — area · budget · key presets · sort · view. Secondary filters live in More / the mobile sheet.
export function FilterBar({ f, morePanel, setMorePanel, onOpenSheet, view, setView }: { f: FilterState; morePanel: boolean; setMorePanel: (b: boolean) => void; onOpenSheet: () => void; view: View; setView: (v: View) => void }) {
  const moreOn = MORE_PRESETS.filter(p => f.preset.includes(p.id)).length + (f.type ? 1 : 0)
  const mobileOn = f.preset.length + (f.type ? 1 : 0) + (f.budget !== 'any' ? 1 : 0)
  return (
    <div className="max-w-6xl mx-auto px-4 border-t border-line/70 pt-4">
      {/* mobile */}
      <div className="md:hidden flex items-center gap-2 pb-3" data-areabar>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1" role="group" aria-label="Filter by area">
          <button data-area="All" aria-pressed={!f.areas.length} onClick={() => f.setAreas(() => [])} className={pill(!f.areas.length)}>All areas</button>
          {AREAS.map(a => <button key={a} data-area={a} aria-pressed={f.areas.includes(a)} onClick={() => f.setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])} className={pill(f.areas.includes(a))}>
            {a}<span className={'text-[11px] tabular-nums ' + (f.areas.includes(a) ? 'text-bone/70' : 'text-muted')}>{f.areaCount(a)}</span></button>)}
        </div>
      </div>
      <div className="md:hidden flex items-center justify-between gap-2 pb-4">
        <span className="text-[13px] text-muted tabular-nums">{f.active > 0 ? f.listLength + ' shown' : ''}</span>
        <div className="flex items-center gap-2"><motion.button whileTap={{ scale: 0.94 }} data-testid="filters-button" onClick={onOpenSheet} aria-haspopup="dialog" className={pill(mobileOn > 0) + ' relative'}>
          Filters{mobileOn > 0 && <span className="w-5 h-5 rounded-full bg-clay text-white text-[11px] grid place-items-center">{mobileOn}</span>}
        </motion.button><SortSelect sort={f.sort} setSort={f.setSort} /><ViewSwitch view={view} setView={setView} /></div>
      </div>

      {/* desktop: one row */}
      <div className="hidden md:block pb-5 overflow-x-auto no-scrollbar" data-areabar>
        <div className="flex items-center gap-1">
          <div className="flex gap-1 shrink-0" role="group" aria-label="Filter by area">
            <button data-area="All" aria-pressed={!f.areas.length} onClick={() => f.setAreas(() => [])} className={pill(!f.areas.length)}>All</button>
            {AREAS.map(a => <button key={a} data-area={a} aria-pressed={f.areas.includes(a)} onClick={() => f.setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])} className={pill(f.areas.includes(a))}>
              {a}</button>)}
          </div>
          <div className="w-px h-6 self-center bg-line shrink-0" aria-hidden />
          <BudgetChips budget={f.budget} setBudget={f.setBudget} />
          <div className="w-px h-6 self-center bg-line shrink-0" aria-hidden />
          {MAIN_PRESETS.map(id => PRESETS.find(p => p.id === id)).filter(Boolean).map(p => <button key={p!.id} aria-pressed={f.preset.includes(p!.id)} onClick={() => f.togglePreset(p!.id)} className={pill(f.preset.includes(p!.id))}>{p!.label}</button>)}
          <div className="flex-1" />
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => setMorePanel(!morePanel)} aria-expanded={morePanel} className={pill(morePanel || moreOn > 0)}>
            More{moreOn > 0 && <span className="w-5 h-5 rounded-full bg-clay text-white text-[11px] grid place-items-center">{moreOn}</span>}
          </motion.button>
          <SortSelect sort={f.sort} setSort={f.setSort} />
          <ViewSwitch view={view} setView={setView} />
        </div>
        {(f.active > 0) && <div className="mt-3 flex items-center gap-3 text-[13px] text-muted tabular-nums"><span>{f.listLength} shown</span><button onClick={f.reset} className="font-medium text-clay">Clear all</button></div>}
        <AnimatePresence initial={false}>
          {morePanel && (
            <motion.div key="panel" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
              <div className="pt-3"><AdvancedPanel {...f} /></div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export { AdvancedPanel, SortSelect }
