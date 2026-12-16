import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import {
  DATA, PRESETS, TYPES, PRICE_CAP, STATUSES, KEY, PENDING_KEY, NOTE_KEY, VIEW_KEY,
  useTheme, useDesktop, setDesktopFlag, areaOf, isArtist, short, copyText, goAct, spring,
  type Preset, type Status, type Entry, type Pipe, type NoteState, type Send, type View,
} from './lib'
import { norm } from './types'
import { sb, fetchAll, savePatch, type Patch } from './sync'
import { Header } from './components/Header'
import { Progress } from './components/Progress'
import { Hero } from './components/Hero'
import { FilterBar, type FilterState } from './components/FilterBar'
import { FilterSheet } from './components/FilterSheet'
import { Card, ListRow, Board } from './components/Results'
import { DetailSheet } from './components/DetailSheet'
import { Chart } from './components/Chart'
import { NextTime } from './components/NextTime'

export default function App() {
  const desktop = useDesktop()
  setDesktopFlag(desktop)
  const [theme, toggleTheme] = useTheme()
  const [q, setQ] = useState('')
  const [preset, setPreset] = useState<string[]>([])
  const [areas, setAreas] = useState<string[]>([])
  const [type, setType] = useState('')
  const [maxP, setMaxP] = useState(PRICE_CAP)
  const [incUnpub, setIncUnpub] = useState(true)
  const [sort, setSort] = useState<'priority' | 'price' | 'distance' | 'az'>('priority')
  const [stFilter, setStFilter] = useState<'All' | Status>('All')
  const [morePanel, setMorePanel] = useState(false)
  const [filterSheetOpen, setFilterSheetOpen] = useState(false)
  const [sel, setSel] = useState<Entry | null>(null)
  const [toast, setToast] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [status, setStatus] = useState<Record<string, Status>>(() => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); const n: Record<string, Status> = {}; for (const [k, v] of Object.entries(o)) n[k] = norm(v as string); return n } catch { return {} } })
  const [notes, setNotes] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(NOTE_KEY) || '{}') } catch { return {} } })
  const [times, setTimes] = useState<Record<string, string>>({})
  const [savedTick, setSavedTick] = useState<Record<string, number>>({})
  const [noteStateMap, setNoteStateMap] = useState<Record<string, NoteState>>({})
  const [view, setViewState] = useState<View>(() => { try { const v = localStorage.getItem(VIEW_KEY) as View | null; if (v === 'cards' || v === 'list' || v === 'board') return v } catch { /* ignore */ } return typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'cards' })
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ } }
  const [undo, setUndo] = useState<{ msg: string; fn: () => void; k: number } | null>(null)
  const undoTimer = useRef(0)
  const offerUndo = (msg: string, fn: () => void) => { window.clearTimeout(undoTimer.current); setUndo({ msg, fn, k: Date.now() }); undoTimer.current = window.setTimeout(() => setUndo(null), 7000) }
  const [syncState, setSyncState] = useState<'loading' | 'synced' | 'saving' | 'saved' | 'retrying' | 'offline'>(sb ? 'loading' : 'offline')
  const pending = useRef<Record<string, Patch>>({})
  const statusRef = useRef(status); statusRef.current = status
  const notesRef = useRef(notes); notesRef.current = notes
  const saveLocal = (n: Record<string, Status>) => { try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* ignore */ } try { localStorage.setItem(PENDING_KEY, JSON.stringify(pending.current)) } catch { /* ignore */ } try { localStorage.setItem(NOTE_KEY, JSON.stringify(notesRef.current)) } catch { /* ignore */ } }
  useEffect(() => { try { const o = JSON.parse(localStorage.getItem(PENDING_KEY) || '{}'); const n: Record<string, Patch> = {}; for (const [k, v] of Object.entries(o)) n[k] = typeof v === 'string' ? { status: norm(v) } : { ...(v as Patch), ...((v as Patch).status ? { status: norm((v as Patch).status) } : {}) }; pending.current = n } catch { /* ignore */ } }, [])
  const mergePending = (id: string, p: Patch) => { pending.current[id] = { ...(pending.current[id] || {}), ...p } }
  const applyServer = (rows: { entry_id: string; status: string; note?: string | null; updated_at?: string }[]) => {
    const n: Record<string, Status> = {}
    const nn: Record<string, string> = { ...notesRef.current }
    const tt: Record<string, string> = {}
    for (const r of rows) { n[r.entry_id] = norm(r.status); nn[r.entry_id] = r.note || ''; if (r.updated_at) tt[r.entry_id] = r.updated_at }
    for (const [id, p] of Object.entries(pending.current)) { if (p.status !== undefined) n[id] = p.status; if (p.note !== undefined) nn[id] = p.note } // keep unsynced local taps
    statusRef.current = n; setStatus(n); notesRef.current = nn; setNotes(nn); setTimes(tt); saveLocal(n)
  }
  const markSaved = (id: string) => { setSavedTick(t => ({ ...t, [id]: Date.now() })); window.setTimeout(() => setSavedTick(t => { const n = { ...t }; delete n[id]; return n }), 1500) }
  const push = async (id: string) => {
    const p = pending.current[id]
    if (!p) return
    await savePatch(id, p)
    const cur = pending.current[id]
    if (cur) {
      if (p.status !== undefined && cur.status === p.status) delete cur.status
      if (p.note !== undefined && cur.note === p.note) delete cur.note
      if (cur.status === undefined && cur.note === undefined) delete pending.current[id]
    }
    setTimes(t => ({ ...t, [id]: new Date().toISOString() }))
    markSaved(id)
  }
  const flush = async () => {
    const ids = Object.keys(pending.current)
    if (!ids.length) return true
    let ok = true
    for (const id of ids) { try { await push(id) } catch { ok = false } }
    saveLocal(statusRef.current)
    return ok
  }
  const pull = async (migrate: boolean) => {
    if (!sb) { setSyncState('offline'); return }
    try {
      await flush()
      const rows = await fetchAll()
      if (migrate) {
        const have = new Set(rows.map(r => r.entry_id))
        const local = Object.entries(statusRef.current).filter(([id, v]) => !have.has(id) && v !== 'To contact').map(([id, v]) => ({ entry_id: id, status: v }))
        for (const l of local) { try { await savePatch(l.entry_id, { status: l.status }); rows.push({ ...l, note: null, updated_at: '' }) } catch { /* retry later */ } }
      }
      applyServer(rows)
      setSyncState(Object.keys(pending.current).length ? 'retrying' : 'synced')
    } catch { setSyncState('offline') }
  }
  const pullRef = useRef(pull); pullRef.current = pull
  useEffect(() => {
    pullRef.current(true)
    const onFocus = () => { if (document.visibilityState !== 'hidden') pullRef.current(false) }
    window.addEventListener('focus', onFocus); document.addEventListener('visibilitychange', onFocus); window.addEventListener('online', onFocus)
    const iv = window.setInterval(() => pullRef.current(false), 10000)
    let ch: ReturnType<NonNullable<typeof sb>['channel']> | null = null
    if (sb) {
      ch = sb.channel('studio_finder_status_live').on('postgres_changes', { event: '*', schema: 'public', table: 'studio_finder_status' }, () => pullRef.current(false)).subscribe()
    }
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); window.removeEventListener('online', onFocus); window.clearInterval(iv); if (sb && ch) sb.removeChannel(ch) }
  }, [])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 24); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  const st = (id: string): Status => status[id] || 'To contact'
  const sendPatch = (id: string) => {
    if (!sb) { setSyncState('offline'); return }
    setSyncState('saving')
    const attempt = async (tries: number): Promise<void> => {
      try {
        await push(id)
        saveLocal(statusRef.current)
        setSyncState(Object.keys(pending.current).length ? 'saving' : 'saved')
        window.setTimeout(() => setSyncState(x => x === 'saved' ? 'synced' : x), 2500)
      } catch {
        if (tries < 6) { setSyncState('retrying'); window.setTimeout(() => { if (pending.current[id]) attempt(tries + 1) }, Math.min(15000, 1000 * 2 ** tries)) }
        else setSyncState('offline')
      }
    }
    attempt(0)
  }
  // Core status write: optimistic, local cache first, then Supabase.
  const writeSt = (id: string, v: Status) => {
    setStatus(s => { const n = { ...s, [id]: v }; statusRef.current = n; mergePending(id, { status: v }); saveLocal(n); return n })
    setTimes(t => ({ ...t, [id]: new Date().toISOString() }))
    sendPatch(id)
  }
  const nameOf = (id: string) => short(DATA.find(e => e.id === id)?.name || id)
  const setSt = (id: string, v: Status, opts?: { silent?: boolean; prefix?: string }) => {
    const prev = statusRef.current[id] || 'To contact'
    if (prev === v) return
    writeSt(id, v)
    if (!opts?.silent) offerUndo((opts?.prefix || '') + nameOf(id) + ': ' + prev + ' → ' + v, () => { writeSt(id, prev); setUndo(null) })
  }
  // Note save state machine: 'saving' while savePatch is in flight, 'saved' for >=2.5s after it resolves, 'error' + retry on rejection.
  const noteTimers = useRef<Record<string, number>>({})
  const noteSavedTimer = useRef<Record<string, number>>({})
  const setNoteState = (id: string, v: NoteState) => setNoteStateMap(s => ({ ...s, [id]: v }))
  const markNoteSaved = (id: string) => {
    window.clearTimeout(noteSavedTimer.current[id])
    setNoteState(id, 'saved')
    noteSavedTimer.current[id] = window.setTimeout(() => setNoteStateMap(s => { if (s[id] !== 'saved') return s; const n = { ...s }; delete n[id]; return n }), 2600)
  }
  const pushNoteWithState = async (id: string) => {
    if (!pending.current[id] || pending.current[id].note === undefined) return
    if (!sb) { saveLocal(statusRef.current); markNoteSaved(id); return }
    setNoteState(id, 'saving')
    try {
      await push(id)
      saveLocal(statusRef.current)
      markNoteSaved(id)
    } catch {
      setNoteState(id, 'error')
    }
  }
  const retryNote = (id: string) => { pushNoteWithState(id) }
  const setNote = (id: string, v: string) => {
    notesRef.current = { ...notesRef.current, [id]: v }; setNotes(notesRef.current)
    mergePending(id, { note: v }); saveLocal(statusRef.current)
    setNoteStateMap(s => { if (!(id in s)) return s; const n = { ...s }; delete n[id]; return n })
    window.clearTimeout(noteTimers.current[id])
    noteTimers.current[id] = window.setTimeout(() => { pushNoteWithState(id) }, 600)
  }
  useEffect(() => { // flush note edits when leaving the page
    const f = () => { for (const id of Object.keys(noteTimers.current)) window.clearTimeout(noteTimers.current[id]); if (Object.keys(pending.current).length) flush() }
    window.addEventListener('pagehide', f); document.addEventListener('visibilitychange', f)
    return () => { window.removeEventListener('pagehide', f); document.removeEventListener('visibilitychange', f) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pipe: Pipe = { set: (id, v) => setSt(id, v), note: id => notes[id] || '', setNote, at: id => times[id] || '', justSaved: id => !!savedTick[id], noteState: id => noteStateMap[id], retryNote }
  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2600) }
  const autoMessaged = (e: Entry) => { if ((statusRef.current[e.id] || 'To contact') === 'To contact') setSt(e.id, 'Messaged', { prefix: 'Auto · ' }) }
  const doCopy = async (e: Entry) => { const ok = await copyText(e.msg); flash(ok ? 'Copied ✓  Paste it to ' + short(e.name) : 'Could not copy: long-press the message instead'); autoMessaged(e) }
  const send: Send = (e, a) => { goAct(e, a, flash); autoMessaged(e) }
  useEffect(() => {
    document.body.style.overflow = sel ? 'hidden' : ''
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setSel(null) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [sel])

  const base = (e: Entry, skip?: string, skipArea?: boolean) => {
    const needle = q.trim().toLowerCase()
    if (needle && !(e.name + ' ' + e.what + ' ' + e.area + ' ' + e.kind + ' ' + e.tier + ' ' + e.price + (isArtist(e) ? ' artist-led artist editorial' : '')).toLowerCase().includes(needle)) return false
    for (const p of PRESETS) if (p.id !== skip && preset.includes(p.id) && !p.test(e)) return false
    if (!skipArea && areas.length && !areas.includes(areaOf(e))) return false
    const t = TYPES.find(x => x.id === type); if (t && !t.test(e)) return false
    if (maxP < PRICE_CAP && (e.pnum !== undefined ? e.pnum > maxP : !incUnpub)) return false
    if (stFilter !== 'All' && st(e.id) !== stFilter) return false
    return true
  }
  const list = useMemo(() => {
    let r = DATA.filter(e => base(e))
    const num = (v?: number) => (v === undefined ? Infinity : v)
    if (sort === 'price') r = [...r].sort((a, b) => num(a.pnum) - num(b.pnum) || a.order - b.order)
    if (sort === 'distance') r = [...r].sort((a, b) => num(a.km) - num(b.km) || a.order - b.order)
    if (sort === 'az') r = [...r].sort((a, b) => short(a.name).localeCompare(short(b.name), 'en'))
    return r
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, preset, areas, type, maxP, incUnpub, sort, stFilter, status])
  const presetCount = (p: Preset) => DATA.filter(e => p.test(e) && base(e, p.id)).length

  const advanced = (areas.length ? 1 : 0) + (type ? 1 : 0) + (maxP < PRICE_CAP ? 1 : 0) + (stFilter !== 'All' ? 1 : 0)
  const active = advanced + preset.length + (q ? 1 : 0)
  const reset = () => { setQ(''); setPreset([]); setAreas([]); setType(''); setMaxP(PRICE_CAP); setStFilter('All'); setIncUnpub(true) }
  const togglePreset = (id: string) => setPreset(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const counts = STATUSES.map(s => [s, DATA.filter(e => st(e.id) === s).length] as const)
  const areaCount = (a: string) => DATA.filter(e => areaOf(e) === a && base(e, undefined, true)).length
  const nextUp = DATA.find(e => st(e.id) === 'To contact')
  const contacted = DATA.filter(e => st(e.id) !== 'To contact').length
  const replied = DATA.filter(e => ['Replied', 'Quoted', 'Booked'].includes(st(e.id))).length

  const filterState: FilterState = {
    preset, togglePreset, presetCount,
    areas, setAreas, areaCount,
    sort, setSort,
    type, setType,
    maxP, setMaxP,
    incUnpub, setIncUnpub,
    stFilter, setStFilter,
    advanced, active, reset, listLength: list.length,
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-28 grain">
        <Header q={q} setQ={setQ} theme={theme} toggleTheme={toggleTheme} scrolled={scrolled} />

        <div className="max-w-6xl mx-auto px-4">
          <Progress data={DATA} counts={counts} contacted={contacted} replied={replied} stFilter={stFilter} setStFilter={setStFilter} syncState={syncState} hasSupabase={!!sb} nextUp={nextUp} onOpenNext={() => nextUp && setSel(nextUp)} />
        </div>

        <FilterBar f={filterState} morePanel={morePanel} setMorePanel={setMorePanel} onOpenSheet={() => setFilterSheetOpen(true)} />

        <div className="max-w-6xl mx-auto px-4">
          <Hero />
        </div>

        <main className="max-w-6xl mx-auto px-4">
          <div className="mt-6 mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl" aria-live="polite">{list.length} {list.length === 1 ? 'place' : 'places'}</h2>
              <div className="text-[13px] text-muted">of {DATA.length} · {active ? active + ' filter' + (active > 1 ? 's' : '') + ' on' : 'all shown'}</div>
            </div>
            <label className="text-sm text-muted flex items-center gap-2"><span className="hidden sm:inline">Sort</span>
              <select value={sort} onChange={e => setSort(e.target.value as typeof sort)} className="h-11 rounded-full border border-line bg-surface px-4 text-ink text-sm">
                <option value="priority">Priority</option><option value="price">Price ↑</option><option value="distance">Nearest</option>
              </select></label>
          </div>
          <div className="-mt-1 mb-4 flex items-center gap-2" role="group" aria-label="View">
            <span className="text-[12px] uppercase tracking-wider text-muted">View</span>
            <div className="inline-flex rounded-full bg-surface border border-line p-1">
              {([['cards', 'Cards'], ['list', 'List'], ['board', 'Board']] as const).map(([v, l]) => (
                <button key={v} data-view={v} aria-pressed={view === v} onClick={() => setView(v)} className={'relative min-h-9 px-3.5 rounded-full text-[13px] font-medium transition-colors ' + (view === v ? 'text-bone' : 'text-muted')}>
                  {view === v && <motion.span layoutId="viewpill" className="absolute inset-0 rounded-full bg-ink" transition={spring} />}
                  <span className="relative">{l}</span>
                </button>))}
            </div>
          </div>

          {list.length === 0 ? (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[28px] bg-surface/80 border border-line p-10 text-center">
              <div className="font-serif text-3xl">Nothing here yet</div>
              <p className="mt-2 text-muted text-[15px]">No place matches every filter. Try removing one, or start over.</p>
              <button onClick={reset} className="mt-5 min-h-12 px-6 rounded-full bg-ink text-bone font-medium">Clear filters</button>
            </motion.div>
          ) : (
            view === 'board' ? (
              <Board list={list} st={st} pipe={pipe} onOpen={setSel} onSend={send} />
            ) : view === 'list' ? (
              <div className="grid gap-2.5" data-listview>
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((e, i) => <ListRow key={e.id} e={e} i={i} status={st(e.id)} pipe={pipe} onOpen={() => setSel(e)} onSend={send} />)}
                </AnimatePresence>
              </div>
            ) : (
              <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout" initial>
                  {list.map((e, i) => <Card key={e.id} e={e} i={i} status={st(e.id)} pipe={pipe} onOpen={() => setSel(e)} onCopy={() => doCopy(e)} onSend={send} />)}
                </AnimatePresence>
              </motion.div>
            )
          )}

          <Chart onPick={setSel} />
          <NextTime />
          <footer className="mt-12 text-[12px] text-muted leading-5 pb-6 max-w-3xl">
            Statuses are saved to Berna's synced database, so they match across phone, laptop and any browser; this device keeps an offline copy. Distances are estimates from St. Luke's BGC, not measured routes. Prices are as published or reported by the source on each card; always confirm. JB Estrada's numbers are unverified. Nothing here sends messages.
          </footer>
        </main>

        <AnimatePresence>{filterSheetOpen && <FilterSheet f={filterState} onClose={() => setFilterSheetOpen(false)} />}</AnimatePresence>
        <AnimatePresence>{sel && <DetailSheet key={sel.id} onSend={send} e={sel} status={st(sel.id)} pipe={pipe} onClose={() => setSel(null)} onCopy={() => doCopy(sel)} />}</AnimatePresence>
        <AnimatePresence>{undo && <motion.div key={'u' + undo.k} role="status" data-undo initial={{ opacity: 0, y: 24, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 24, x: '-50%' }} transition={spring}
          className="fixed z-[80] left-1/2 bottom-5 flex items-center gap-3 bg-ink text-bone text-[14px] pl-5 pr-2 py-2 rounded-full shadow-2xl max-w-[94vw]">
          <span className="truncate">{undo.msg}</span>
          <button onClick={undo.fn} className="shrink-0 min-h-9 px-3.5 rounded-full bg-bone text-ink font-semibold text-[13px]">Undo</button>
        </motion.div>}</AnimatePresence>
        <AnimatePresence>{toast && <motion.div key="t" role="status" initial={{ opacity: 0, y: 16, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 16, x: '-50%' }} transition={spring}
          className="fixed z-[70] left-1/2 bottom-[76px] bg-ink/90 text-bone text-sm px-5 py-3 rounded-full shadow-2xl max-w-[90vw] text-center">{toast}</motion.div>}</AnimatePresence>
      </div>
    </MotionConfig>
  )
}
