import { useEffect, useMemo, useState } from 'react'
import raw from './data.json'
import { STATUSES, type Entry, type Status } from './types'

const DATA = raw as Entry[]
const AREAS = ['Makati', 'BGC', 'Pasig', 'Pasay']
const TYPES: { id: string; label: string; test: (e: Entry) => boolean }[] = [
  { id: 'studio', label: 'Studio', test: e => e.kind === 'All-in' || e.kind === 'Rental' },
  { id: 'photographer', label: 'Photographer', test: e => e.kind === 'Photographer' },
  { id: 'allin', label: 'All-in', test: e => e.kind === 'All-in' },
  { id: 'rental', label: 'Rental', test: e => e.kind === 'Rental' },
  { id: 'gallery', label: 'Gallery', test: e => e.kind === 'Gallery' },
]
const PRICE_CAP = 25000
const KEY = 'studio-finder-dec17-status'
const digits = (s: string) => s.replace(/[^0-9]/g, '')
const enc = encodeURIComponent
const fmt = (n: number) => '₱' + n.toLocaleString('en-PH')
const short = (n: string) => n.split(' (')[0]

interface L { label: string; href: string; main?: boolean; icon: string }
function links(e: Entry): L[] {
  const out: L[] = []
  const tel = e.phone || e.mobile
  if (tel) out.push({ label: e.phone && e.mobile ? 'Call (1st number)' : 'Call', href: 'tel:' + tel, main: true, icon: '📞' })
  if (e.phone && e.mobile) out.push({ label: 'Call (2nd number)', href: 'tel:' + e.mobile, icon: '📞' })
  if (e.mobile) out.push({ label: 'WhatsApp', href: 'https://wa.me/' + digits(e.mobile) + '?text=' + enc(e.msg), main: true, icon: '💬' })
  if (e.mobile) out.push({ label: 'Viber', href: 'viber://chat?number=%2B' + digits(e.mobile), icon: '🟣' })
  if (e.ig) out.push({ label: 'Instagram', href: 'https://instagram.com/' + e.ig, icon: '📷' })
  if (e.fb) out.push({ label: 'Facebook', href: e.fb, icon: '👍' })
  if (e.email) out.push({ label: 'Email', href: 'mailto:' + e.email + '?subject=' + enc('Shoot inquiry: Thu 17 Dec, 1-10PM') + '&body=' + enc(e.msg), icon: '✉️' })
  if (e.web) out.push({ label: 'Website / booking', href: e.web, icon: '🔗' })
  return out
}

async function copyText(t: string): Promise<boolean> {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true } } catch { /* fall through */ }
  const ta = document.createElement('textarea')
  ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0'
  document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, t.length)
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  document.body.removeChild(ta)
  return ok
}

const statusColor: Record<Status, string> = {
  'To contact': 'bg-stone-100 text-stone-600', Contacted: 'bg-sky-100 text-sky-700', Replied: 'bg-amber-100 text-amber-800', Booked: 'bg-emerald-100 text-emerald-700', No: 'bg-rose-100 text-rose-600',
}

function Chip({ on, children, onClick, tone }: { on?: boolean; children: React.ReactNode; onClick: () => void; tone?: string }) {
  return <button type="button" onClick={onClick} aria-pressed={on}
    className={'shrink-0 h-10 px-4 rounded-full text-sm font-medium border transition active:scale-95 whitespace-nowrap ' + (on ? 'bg-ink text-white border-ink' : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400') + ' ' + (tone || '')}>{children}</button>
}

export default function App() {
  const [q, setQ] = useState('')
  const [areas, setAreas] = useState<string[]>([])
  const [type, setType] = useState('')
  const [open, setOpen] = useState<'any' | 'overlap' | 'full'>('any')
  const [wa, setWa] = useState(false)
  const [maxP, setMaxP] = useState(PRICE_CAP)
  const [incUnpub, setIncUnpub] = useState(true)
  const [sort, setSort] = useState<'priority' | 'price' | 'distance'>('priority')
  const [stFilter, setStFilter] = useState<'All' | Status>('All')
  const [showPrice, setShowPrice] = useState(false)
  const [sel, setSel] = useState<Entry | null>(null)
  const [toast, setToast] = useState('')
  const [status, setStatus] = useState<Record<string, Status>>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } })
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(status)) } catch { /* ignore */ } }, [status])
  const st = (id: string): Status => status[id] || 'To contact'
  const setSt = (id: string, v: Status) => setStatus(s => ({ ...s, [id]: v }))
  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 1800) }
  const doCopy = async (e: Entry) => { const ok = await copyText(e.msg); flash(ok ? 'Message copied ✓  ' + short(e.name) : 'Could not copy: long-press the message to copy') }

  useEffect(() => {
    document.body.style.overflow = sel ? 'hidden' : ''
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setSel(null) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [sel])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const t = TYPES.find(x => x.id === type)
    let r = DATA.filter(e => {
      if (needle && !(e.name + ' ' + e.what + ' ' + e.area + ' ' + e.kind + ' ' + e.tier + ' ' + e.price).toLowerCase().includes(needle)) return false
      if (areas.length && !(areas.includes(e.area) || e.area === 'Any')) return false
      if (t && !t.test(e)) return false
      if (open === 'full' && e.window !== 'full') return false
      if (open === 'overlap' && e.window === 'unknown') return false
      if (wa && !e.mobile) return false
      if (e.pnum !== undefined ? (maxP < PRICE_CAP && e.pnum > maxP) : (maxP < PRICE_CAP && !incUnpub)) return false
      if (stFilter !== 'All' && st(e.id) !== stFilter) return false
      return true
    })
    const num = (v?: number) => (v === undefined ? Infinity : v)
    if (sort === 'price') r = [...r].sort((a, b) => num(a.pnum) - num(b.pnum) || a.order - b.order)
    if (sort === 'distance') r = [...r].sort((a, b) => num(a.km) - num(b.km) || a.order - b.order)
    return r
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, areas, type, open, wa, maxP, incUnpub, sort, stFilter, status])

  const active = (areas.length ? 1 : 0) + (type ? 1 : 0) + (open !== 'any' ? 1 : 0) + (wa ? 1 : 0) + (maxP < PRICE_CAP ? 1 : 0) + (stFilter !== 'All' ? 1 : 0) + (q ? 1 : 0)
  const reset = () => { setQ(''); setAreas([]); setType(''); setOpen('any'); setWa(false); setMaxP(PRICE_CAP); setStFilter('All'); setIncUnpub(true) }
  const counts = STATUSES.map(s => [s, DATA.filter(e => st(e.id) === s).length] as const)

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-stone-200" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-6xl mx-auto px-4 pt-3 pb-2 flex items-center gap-3">
          <div className="hidden sm:block font-semibold tracking-tight text-lg shrink-0">📸 Shoot Thu 17 Dec</div>
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">⌕</span>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search studios, photographers, areas…" inputMode="search" aria-label="Search"
              className="w-full h-11 pl-9 pr-9 rounded-full bg-white border border-stone-200 text-base outline-none focus:border-ink" />
            {q && <button aria-label="Clear" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-stone-100 text-stone-500">×</button>}
          </div>
          {active > 0 && <button onClick={reset} className="h-11 px-3 text-sm font-medium text-accent shrink-0">Clear ({active})</button>}
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          <Chip on={!areas.length} onClick={() => setAreas([])}>All areas</Chip>
          {AREAS.map(a => <Chip key={a} on={areas.includes(a)} onClick={() => setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])}>{a}</Chip>)}
          <span className="w-px bg-stone-200 shrink-0 my-1" />
          {TYPES.map(t => <Chip key={t.id} on={type === t.id} onClick={() => setType(type === t.id ? '' : t.id)}>{t.label}</Chip>)}
          <span className="w-px bg-stone-200 shrink-0 my-1" />
          <Chip on={open !== 'any'} onClick={() => setOpen(open === 'any' ? 'overlap' : open === 'overlap' ? 'full' : 'any')}>
            {open === 'any' ? '🕐 Open 1–10 PM' : open === 'overlap' ? '🕐 Overlaps 1–10 PM' : '🕐 Open all of 1–10 PM'}</Chip>
          <Chip on={wa} onClick={() => setWa(!wa)}>💬 Has WhatsApp</Chip>
          <Chip on={maxP < PRICE_CAP || showPrice} onClick={() => setShowPrice(!showPrice)}>₱ {maxP < PRICE_CAP ? 'up to ' + fmt(maxP) : 'Price'}</Chip>
        </div>
        {showPrice && (
          <div className="max-w-6xl mx-auto px-4 pb-3 fade">
            <div className="rounded-2xl bg-white border border-stone-200 p-4">
              <div className="flex justify-between text-sm mb-2"><span className="text-stone-500">Max published price (3–4 hr block)</span><b>{maxP >= PRICE_CAP ? 'Any' : fmt(maxP)}</b></div>
              <input type="range" min={2000} max={PRICE_CAP} step={500} value={maxP} onChange={e => setMaxP(+e.target.value)} className="w-full h-8" aria-label="Maximum price" />
              <div className="flex justify-between text-xs text-stone-400"><span>₱2k</span><span>₱{PRICE_CAP / 1000}k = no limit</span></div>
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={incUnpub} onChange={e => setIncUnpub(e.target.checked)} className="w-5 h-5" /> Include places that don't publish a price</label>
              <div className="mt-3 text-sm text-stone-500">Status</div>
              <div className="mt-1 flex gap-2 overflow-x-auto no-scrollbar">
                {(['All', ...STATUSES] as const).map(s => <Chip key={s} on={stFilter === s} onClick={() => setStFilter(s)}>{s}</Chip>)}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4">
        <section className="pt-5 pb-2">
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight">Portrait + full-body shoot</h1>
          <p className="mt-1 text-stone-600 text-[15px]">Thu 17 Dec 2026, anytime 1–10 PM · near St. Luke's BGC · budget under ₱50k for hair, makeup and photographer · nothing has been sent.</p>
          <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar">
            {counts.map(([s, n]) => <button key={s} onClick={() => setStFilter(stFilter === s ? 'All' : s)} className={'shrink-0 rounded-2xl px-4 py-2 text-left border ' + (stFilter === s ? 'border-ink' : 'border-transparent') + ' ' + statusColor[s]}><div className="text-xl font-semibold leading-none">{n}</div><div className="text-xs mt-1">{s}</div></button>)}
          </div>
        </section>

        <details open className="mt-4 rounded-3xl bg-ink text-white p-4 sm:p-5">
          <summary className="cursor-pointer list-none flex items-center justify-between"><span className="font-semibold text-lg">⚡ Top 12 priority · copy &amp; go</span><span className="text-xs text-white/60">tap to fold</span></summary>
          <p className="text-sm text-white/60 mt-1">Copy the message, then paste it into WhatsApp, Viber, Instagram or email.</p>
          <ol className="mt-3 grid gap-2 md:grid-cols-2">
            {DATA.slice(0, 12).map(e => (
              <li key={e.id} className="flex items-center gap-2 rounded-2xl bg-white/10 p-2 pl-3">
                <span className="w-6 text-white/50 text-sm tabular-nums">{e.order}</span>
                <button onClick={() => setSel(e)} className="flex-1 min-w-0 text-left"><div className="truncate font-medium">{short(e.name)}</div><div className="truncate text-xs text-white/60">{e.pnum ? 'from ' + fmt(e.pnum) : e.price} · {e.area === 'Any' ? 'Any area' : e.area}</div></button>
                <span className={'hidden sm:inline text-[11px] px-2 py-0.5 rounded-full ' + statusColor[st(e.id)]}>{st(e.id)}</span>
                <button onClick={() => doCopy(e)} className="h-11 px-4 rounded-xl bg-white text-ink text-sm font-semibold active:scale-95">Copy</button>
              </li>
            ))}
          </ol>
        </details>

        <div className="mt-8 mb-3 flex items-end justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight" aria-live="polite">{list.length} {list.length === 1 ? 'result' : 'results'} <span className="text-stone-400 font-normal text-base">of {DATA.length}</span></h2>
          <label className="text-sm text-stone-500 flex items-center gap-2">Sort
            <select value={sort} onChange={e => setSort(e.target.value as typeof sort)} className="h-10 rounded-full border border-stone-200 bg-white px-3 text-ink text-sm">
              <option value="priority">Priority</option><option value="price">Price (low to high)</option><option value="distance">Distance (nearest)</option>
            </select></label>
        </div>

        {list.length === 0 ? (
          <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center"><div className="text-4xl">🫥</div><p className="mt-2 font-medium">Nothing matches those filters.</p><button onClick={reset} className="mt-3 h-11 px-5 rounded-full bg-ink text-white">Clear filters</button></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((e, i) => <Card key={e.id} e={e} i={i} status={st(e.id)} onOpen={() => setSel(e)} onCopy={() => doCopy(e)} />)}
          </div>
        )}

        <Chart onPick={setSel} />
        <NextTime />
        <footer className="mt-10 text-xs text-stone-500 leading-5 pb-6">
          Distances are estimates from St. Luke's BGC, not measured routes. Prices are as published or reported by the listing named on each card; always confirm. JB Estrada's numbers are unverified. Status is saved on this device only. Nothing here sends messages: every contact button opens your own app.
        </footer>
      </main>

      {sel && <Sheet e={sel} status={st(sel.id)} onStatus={v => setSt(sel.id, v)} onClose={() => setSel(null)} onCopy={() => doCopy(sel)} />}
      {toast && <div role="status" className="fixed z-[60] left-1/2 -translate-x-1/2 bottom-6 bg-ink text-white text-sm px-4 py-3 rounded-full shadow-xl fade max-w-[90vw] text-center" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>{toast}</div>}
    </div>
  )
}

function Card({ e, i, status, onOpen, onCopy }: { e: Entry; i: number; status: Status; onOpen: () => void; onCopy: () => void }) {
  const wa = e.mobile
  return (
    <article onClick={onOpen} className="card-in group cursor-pointer overflow-hidden rounded-3xl bg-white border border-stone-200 shadow-sm hover:shadow-lg transition flex flex-col" style={{ animationDelay: Math.min(i, 8) * 30 + 'ms' }}>
      <div className="relative aspect-[16/10] bg-gradient-to-br from-stone-200 to-stone-100 overflow-hidden">
        {e.imgs[0] ? <img src={e.imgs[0]} alt={e.name + ' (photo from their own site)'} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
          : <div className="w-full h-full flex items-center justify-center p-6 text-center font-semibold text-stone-500">{short(e.name)}</div>}
        <span className="absolute top-3 left-3 bg-white/95 text-xs font-semibold rounded-full px-2.5 py-1">#{e.order}</span>
        <span className={'absolute top-3 right-3 text-xs font-medium rounded-full px-2.5 py-1 ' + statusColor[status]}>{status}</span>
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          <Tag>{e.area === 'Any' ? 'Any area' : e.area}</Tag><Tag>{e.kind}</Tag><Tag>{e.tier}</Tag>
          {e.window === 'full' && <Tag tone="bg-emerald-50 text-emerald-700">Open 1–10 PM</Tag>}
          {e.window === 'partial' && <Tag tone="bg-amber-50 text-amber-800">{e.windowNote}</Tag>}
          {wa && <Tag tone="bg-green-50 text-green-700">WhatsApp</Tag>}
          {e.id === 'jb' && <Tag tone="bg-rose-50 text-rose-700">⚠ Unverified numbers</Tag>}
        </div>
        <h3 className="text-lg font-semibold leading-snug tracking-tight">{e.name}</h3>
        <div className="text-[15px] font-medium text-ink line-clamp-2">{e.price}</div>
        <div className="text-xs text-stone-500">{e.km !== undefined ? '≈ ' + e.km + ' km from St. Luke\'s BGC (estimate)' : 'Distance not estimated'}</div>
        <p className="text-sm text-stone-600 line-clamp-2">{e.what}</p>
        <div className="mt-auto pt-2 flex gap-2">
          <button onClick={ev => { ev.stopPropagation(); onCopy() }} className="flex-1 h-12 rounded-2xl bg-ink text-white font-semibold active:scale-95 transition">📋 Copy message</button>
          {wa ? <a onClick={ev => ev.stopPropagation()} href={'https://wa.me/' + digits(wa) + '?text=' + enc(e.msg)} target="_blank" rel="noopener noreferrer" className="h-12 px-4 rounded-2xl bg-[#25d366] text-white font-semibold flex items-center active:scale-95" aria-label={'WhatsApp ' + e.name}>💬</a>
            : <button className="h-12 px-4 rounded-2xl border border-stone-200 text-stone-600 font-medium" onClick={ev => { ev.stopPropagation(); onOpen() }}>Details</button>}
        </div>
      </div>
    </article>
  )
}
function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) { return <span className={'rounded-full px-2.5 py-1 ' + (tone || 'bg-stone-100 text-stone-600')}>{children}</span> }

function Sheet({ e, status, onStatus, onClose, onCopy }: { e: Entry; status: Status; onStatus: (v: Status) => void; onClose: () => void; onCopy: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center" role="dialog" aria-modal="true" aria-label={e.name}>
      <div className="absolute inset-0 bg-black/50 fade" onClick={onClose} />
      <div className="sheet relative w-full md:max-w-2xl max-h-[92vh] md:max-h-[88vh] overflow-y-auto overscroll-contain bg-paper rounded-t-[28px] md:rounded-[28px] shadow-2xl" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 pt-3 pb-2 bg-paper/95 backdrop-blur">
          <div className="mx-auto md:hidden absolute left-1/2 -translate-x-1/2 top-2 w-10 h-1.5 rounded-full bg-stone-300" />
          <span className="text-xs text-stone-500 mt-2">#{e.order} priority</span>
          <button onClick={onClose} aria-label="Close" className="w-10 h-10 rounded-full bg-white border border-stone-200 text-xl mt-1">×</button>
        </div>
        {e.imgs.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 snap-x">
            {e.imgs.map(s => <img key={s} src={s} alt={e.name + ' photo'} loading="lazy" className="snap-center shrink-0 w-[88%] md:w-[70%] aspect-[16/10] object-cover rounded-2xl" />)}
          </div>
        )}
        <div className="p-4 pt-3 space-y-4">
          <div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-medium"><Tag>{e.area === 'Any' ? 'Any area' : e.area}</Tag><Tag>{e.kind}</Tag><Tag>{e.tier}</Tag>
              {e.window === 'full' && <Tag tone="bg-emerald-50 text-emerald-700">Open 1–10 PM</Tag>}{e.window === 'partial' && <Tag tone="bg-amber-50 text-amber-800">{e.windowNote}</Tag>}</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{e.name}</h2>
            <div className="mt-1 font-medium">{e.price}</div>
            <div className="text-sm text-stone-500">{e.km !== undefined ? '≈ ' + e.km + ' km from St. Luke\'s BGC (estimate)' : 'Distance not estimated'} · Hours: {e.hours}</div>
          </div>
          {e.flag && <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-3">⚠ {e.flag}</div>}
          <p className="text-[15px] text-stone-700 leading-6">{e.what}</p>

          <div className="rounded-2xl bg-white border border-stone-200 p-3">
            <div className="text-xs font-semibold text-stone-500 mb-1">READY MESSAGE (Taglish)</div>
            <p className="text-[15px] leading-6 select-text">{e.msg}</p>
          </div>
          <button onClick={onCopy} className="w-full h-14 rounded-2xl bg-ink text-white text-lg font-semibold active:scale-[.98] transition">📋 Copy message</button>

          <div className="grid grid-cols-2 gap-2">
            {links(e).map(l => <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
              className={'h-12 rounded-2xl flex items-center justify-center gap-2 text-[15px] font-medium active:scale-95 transition ' + (l.main ? 'bg-accent text-white' : 'bg-white border border-stone-200')}><span>{l.icon}</span>{l.label}</a>)}
          </div>
          {!(e.phone || e.mobile || e.email) && <p className="text-sm text-stone-500">No phone or email published: use the website or Instagram.</p>}

          <div>
            <div className="text-xs font-semibold text-stone-500 mb-2">STATUS (saved on this device)</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">{STATUSES.map(s => <Chip key={s} on={status === s} onClick={() => onStatus(s)}>{s}</Chip>)}</div>
          </div>
          <p className="text-xs text-stone-500 break-words">Source: {e.src}</p>
        </div>
      </div>
    </div>
  )
}

function Chart({ onPick }: { onPick: (e: Entry) => void }) {
  const pts = DATA.filter(e => e.pnum !== undefined && e.km !== undefined && (e.kind === 'All-in' || e.kind === 'Rental'))
  const [hot, setHot] = useState<Entry | null>(null)
  const W = 640, H = 340, L = 56, R = 16, T = 16, B = 44
  const x0 = 4, x1 = 10, y1 = 20000
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R)
  const Y = (v: number) => H - B - (v / y1) * (H - T - B)
  const seen: Record<string, number> = {}
  const placed = pts.map(e => { const k = e.km + ':' + e.pnum; const n = seen[k] = (seen[k] ?? -1) + 1; return { e, cx: X(e.km!) + n * 13, cy: Y(e.pnum!) } })
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">Price vs distance</h2>
      <p className="text-sm text-stone-500">Published price for a 3–4 hr block against estimated km from St. Luke's BGC. Lower-left is cheap and close. Dots at identical values are nudged apart. Tap a dot.</p>
      <div className="mt-3 rounded-3xl bg-white border border-stone-200 p-3">
        <svg viewBox={'0 0 ' + W + ' ' + H} className="w-full h-auto" role="img" aria-label="Scatter chart of price versus distance">
          {[0, 5000, 10000, 15000, 20000].map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#eee" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="#999">{v ? v / 1000 + 'k' : '0'}</text></g>)}
          {[4, 5, 6, 7, 8, 9, 10].map(v => <g key={v}><line x1={X(v)} x2={X(v)} y1={T} y2={H - B} stroke="#f3f3f3" /><text x={X(v)} y={H - B + 18} textAnchor="middle" fontSize="11" fill="#999">{v}</text></g>)}
          <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#777">km from St. Luke's BGC (est.)</text>
          <text x={14} y={H / 2} fontSize="12" fill="#777" transform={'rotate(-90 14 ' + H / 2 + ')'} textAnchor="middle">₱ per 3–4 hrs</text>
          {placed.map(({ e, cx, cy }) => (
            <g key={e.id} onClick={() => setHot(e)} className="cursor-pointer" role="button" tabIndex={0} aria-label={short(e.name)} onKeyDown={k => { if (k.key === 'Enter') setHot(e) }}>
              <circle cx={cx} cy={cy} r={16} fill="transparent" />
              <circle cx={cx} cy={cy} r={hot?.id === e.id ? 9 : 7} fill={e.kind === 'All-in' ? '#e5484d' : '#14110f'} fillOpacity=".85" stroke="#fff" strokeWidth="2" />
            </g>
          ))}
        </svg>
        <div className="flex gap-4 text-xs text-stone-500 px-2"><span><b className="text-accent">●</b> All-in</span><span><b>●</b> Rental only</span></div>
        <div className="mt-2 min-h-[56px] rounded-2xl bg-stone-50 p-3 flex items-center justify-between gap-3">
          {hot ? <><div className="min-w-0"><div className="font-semibold truncate">{short(hot.name)}</div><div className="text-xs text-stone-500">≈ {hot.km} km · {hot.price}</div></div><button onClick={() => onPick(hot)} className="h-10 px-4 rounded-full bg-ink text-white text-sm shrink-0">Open</button></>
            : <span className="text-sm text-stone-400">Tap a dot to see the studio.</span>}
        </div>
      </div>
    </section>
  )
}

function NextTime() {
  const steps = [
    { n: 1, t: 'WhatsApp Business', d: 'First unlock: approved message templates send automatically.', fee: 'Possible fees: Meta bills business-initiated template messages. Confirm current rates before signing up.' },
    { n: 2, t: 'Viber Business', d: 'A dedicated business account for Viber chats.', fee: 'Possible fees: business accounts are usually paid. Confirm before signing up.' },
    { n: 3, t: 'Telegram bot', d: 'A bot account that can message and take replies.', fee: 'Creating a bot is normally free, but people must start the chat first. Confirm before building.' },
    { n: 4, t: 'Instagram + Facebook', d: 'Instagram professional account and a Facebook Page, DMs through Meta Business Suite.', fee: 'Manual DMs in Business Suite are normally free. Automation may need extra setup. Confirm first.' },
  ]
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight">Next time: automated sending</h2>
      <p className="text-sm text-stone-500">Today you copy and tap. Next time these could send for you. None of this is connected, and each step needs Berna's one-tap OK before anything is set up.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(s => (
          <div key={s.n} className="rounded-3xl bg-white border border-stone-200 p-4 flex flex-col gap-2">
            <div className="text-accent font-semibold">Step {s.n}</div>
            <div className="font-semibold">{s.t}</div>
            <div className="text-sm text-stone-600">{s.d}</div>
            <div className="text-xs rounded-xl bg-amber-50 text-amber-900 p-2">💸 {s.fee}</div>
            <div className="mt-auto text-xs font-medium text-accent">Needs Berna's one-tap OK</div>
          </div>
        ))}
      </div>
    </section>
  )
}
