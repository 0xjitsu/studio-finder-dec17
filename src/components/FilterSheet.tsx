import { motion, useDragControls, type PanInfo } from 'motion/react'
import { PRESETS, spring } from '../lib'
import { Chip } from './ui'
import { AdvancedPanel, SortSelect, BudgetChips, type FilterState } from './FilterBar'

export function FilterSheet({ f, onClose }: { f: FilterState; onClose: () => void }) {
  const controls = useDragControls()
  const onEnd = (_: unknown, info: PanInfo) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose() }
  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label="Filters" data-testid="filter-sheet">
      <motion.div className="absolute inset-0 bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} onDragEnd={onEnd}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={spring}
        className="relative w-full max-h-[85vh] flex flex-col bg-bone rounded-t-[30px] shadow-2xl overflow-hidden">
        <div onPointerDown={ev => controls.start(ev)} className="touch-none cursor-grab active:cursor-grabbing shrink-0 pt-2.5 pb-2 px-4 flex items-center justify-between">
          <span className="font-serif text-lg">Filters</span>
          <span className="w-10 h-1.5 rounded-full bg-muted absolute left-1/2 -translate-x-1/2 top-2.5" aria-hidden />
          <button onClick={onClose} aria-label="Close filters" className="w-11 h-11 rounded-full bg-surface border border-line text-xl grid place-items-center">×</button>
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1 px-4 pb-4 space-y-4">
          <div>
            <div className="text-[12px] uppercase tracking-wider text-muted mb-2">Budget</div>
            <BudgetChips budget={f.budget} setBudget={f.setBudget} />
          </div>
          <div>
            <div className="text-[12px] uppercase tracking-wider text-muted mb-2">Presets</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map(p => <Chip key={p.id} on={f.preset.includes(p.id)} onClick={() => f.togglePreset(p.id)} count={f.presetCount(p)}><span aria-hidden>{p.icon}</span>{p.label}</Chip>)}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] uppercase tracking-wider text-muted">Sort</span>
            <SortSelect sort={f.sort} setSort={f.setSort} />
          </div>
          <AdvancedPanel {...f} />
        </div>
        <div className="shrink-0 border-t border-line bg-bone/95 backdrop-blur px-4 pt-3 flex items-center justify-between gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
          <button onClick={f.reset} className="min-h-12 px-2 text-sm text-clay font-medium">Clear all</button>
          <button onClick={onClose} className="min-h-12 px-6 rounded-full bg-ink text-bone text-sm font-medium">Show {f.listLength}</button>
        </div>
      </motion.div>
    </div>
  )
}
