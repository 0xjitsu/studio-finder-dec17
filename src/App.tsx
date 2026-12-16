import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence, MotionConfig, useDragControls, type PanInfo } from 'motion/react'
import raw from './data.json'
import { STATUSES, norm, type Entry, type Status } from './types'
import { sb, fetchAll, savePatch, type Patch } from './sync'

const DATA = raw as Entry[]
const AREAS = ['BGC', 'Makati', 'Pasig', 'Other']
// Area buckets for the chips: BGC / Makati / Pasig by the entry's area; everything else (Pasay, "Any" = travels to you) is Other.
const areaOf = (e: Entry) => (e.area === 'BGC' || e.area === 'Makati' || e.area === 'Pasig') ? e.area : 'Other'
const isBespoke = (e: Entry) => (e.tags || []).includes('all-in-bespoke')
// HMUA (hair & makeup): entry.hmua is 'included' | 'addon' | 'none' | 'unknown' (missing = unknown, badge hidden).
const hmuaOf = (e: Entry): 'included' | 'addon' | 'none' | 'unknown' => { const h = String(e.hmua ?? '').toLowerCase().trim(); if (/^(included|yes|incl)/.test(h) || h === 'true') return 'included'; if (/^(add|extra|optional|paid)/.test(h)) return 'addon'; if (/^(none|no)$/.test(h) || h === 'false') return 'none'; return 'unknown' }
const hmuaLabel = (e: Entry) => { const h = hmuaOf(e); if (h === 'included') return '💄 HMUA included'; if (h === 'addon') return '💄 HMUA add-on' + (e.hmua_price !== undefined && e.hmua_price !== null && e.hmua_price !== '' ? ' ' + (typeof e.hmua_price === 'number' ? fmt(e.hmua_price) : String(e.hmua_price)) : ''); if (h === 'none') return 'No HMUA'; return '' }
const hmuaTone = (e: Entry) => hmuaOf(e) === 'included' ? 'bg-pink-50 text-pink-700' : hmuaOf(e) === 'addon' ? 'bg-amber-50 text-amber-800' : 'bg-surface-2 text-muted'
function HmuaBadge({ e }: { e: Entry }) { const l = hmuaLabel(e); return l ? <span data-hmua={hmuaOf(e)} title={e.hmua_note || undefined}><Tag tone={hmuaTone(e)}>{l}</Tag></span> : null }
const kmLabel = (e: Entry) => e.km !== undefined && e.km !== null ? '≈ ' + e.km + ' km' : '— km'
const ARTIST_IDS = new Set(DATA.filter(e => (e.kind === 'Photographer' && (e.tier === 'Artist' || e.tier === 'Premium')) || (e.tier === 'Artist' && e.kind !== 'Photographer')).map(e => e.id))
const isArtist = (e: Entry) => ARTIST_IDS.has(e.id)
const TYPES: { id: string; label: string; test: (e: Entry) => boolean }[] = [
  { id: 'studio', label: 'Studio', test: e => e.kind === 'All-in' || e.kind === 'Rental' },
  { id: 'allin', label: 'All-in', test: e => e.kind === 'All-in' },
  { id: 'rental', label: 'Rental only', test: e => e.kind === 'Rental' },
  { id: 'photographer', label: 'Photographer', test: e => e.kind === 'Photographer' },
  { id: 'gallery', label: 'Gallery', test: e => e.kind === 'Gallery' },
]
type Preset = { id: string; label: string; icon: string; test: (e: Entry) => boolean }
const PRESETS: Preset[] = [
  { id: 'allin20', label: 'All-in under ₱20k', icon: '✨', test: e => e.kind === 'All-in' && e.pnum !== undefined && e.pnum < 20000 },
  { id: 'artist', label: 'Artist-led', icon: '🎨', test: isArtist },
  { id: 'bgc', label: 'Near BGC', icon: '📍', test: e => e.area === 'BGC' || (e.km !== undefined && e.km <= 6) },
  { id: 'bespoke', label: 'All-in bespoke', icon: '💎', test: isBespoke },
  { id: 'hmua', label: 'HMUA included', icon: '💄', test: e => hmuaOf(e) === 'included' },
  { id: 'late', label: 'Open late', icon: '🌙', test: e => e.window === 'full' },
  { id: 'wa', label: 'Has WhatsApp', icon: '💬', test: e => !!e.mobile },
]
const PRICE_CAP = 25000
const KEY = 'studio-finder-dec17-status'
const PENDING_KEY = 'studio-finder-dec17-pending'
const digits = (s: string) => s.replace(/[^0-9]/g, '')
const enc = encodeURIComponent
const fmt = (n: number) => '₱' + n.toLocaleString('en-PH')
const short = (n: string) => n.split(' (')[0]
const waHref = (e: Entry) => (e.mobile ? 'https://wa.me/' + digits(e.mobile) + '?text=' + enc(e.msg) : '')
const priceShort = (e: Entry) => (e.pnum !== undefined ? 'from ' + fmt(e.pnum) : e.kind === 'Gallery' ? 'Referrals' : 'Rate on request')
const spring = { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.8 }
const EASE_LUX: [number, number, number, number] = [0.32, 0.72, 0, 1]
const tap = () => { try { navigator.vibrate?.(8) } catch { /* unsupported */ } }
const THEME_KEY = 'sf-theme'
type Theme = 'dark' | 'light'
function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'))
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); try { localStorage.setItem(THEME_KEY, theme) } catch { /* ignore */ } }, [theme])
  return [theme, () => setTheme(t => t === 'dark' ? 'light' : 'dark')]
}


function copySync(t: string): boolean {
  // Runs inside the tap so the browser allows it; execCommand is synchronous, so it works before navigation.
  let ok = false
  const ta = document.createElement('textarea')
  ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0'; ta.style.fontSize = '16px'
  document.body.appendChild(ta)
  const sel = document.getSelection(); const prev = sel && sel.rangeCount ? sel.getRangeAt(0) : null
  ta.focus(); ta.select(); ta.setSelectionRange(0, t.length)
  try { ok = document.execCommand('copy') } catch { ok = false }
  document.body.removeChild(ta)
  if (prev && sel) { sel.removeAllRanges(); sel.addRange(prev) }
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(() => {}, () => {})
  return ok
}
async function copyText(t: string): Promise<boolean> {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true } } catch { /* fallback */ }
  return copySync(t)
}
type Chan = 'wa' | 'waapp' | 'gmail' | 'mailapp' | 'sms' | 'viber' | 'viberchat' | 'email' | 'ig' | 'fb' | 'web' | 'call'
interface Act { ch: Chan; label: string; hint: string; icon: string; href: string; prefill: boolean; external: boolean }
const SUBJECT = 'Studio inquiry – Thu 17 Dec shoot'
function fbId(fb?: string): string {
  if (!fb) return ''
  const m = fb.match(/(?:facebook\.com|fb\.com)\/(?:profile\.php\?id=)?([^/?#]+)/i)
  return m ? m[1] : (/^[\w.]+$/.test(fb) ? fb : '')
}
// Desktop = laptop/desktop browser (Mac counts). Touch-first phones/tablets stay on v3 links.
function detectDesktop(): boolean {
  if (typeof window === 'undefined') return false
  const ua = navigator.userAgent
  const mobileUA = /Android|iPhone|iPod|IEMobile|Opera Mini/i.test(ua) || (/iPad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))
  const fine = window.matchMedia('(pointer: fine)').matches || !window.matchMedia('(pointer: coarse)').matches // headless/no-pointer desktops count too
  return !mobileUA && fine && window.innerWidth >= 768
}
const useDesktop = (): boolean => {
  const [d, setD] = useState(detectDesktop)
  useEffect(() => {
    const f = () => setD(detectDesktop())
    window.addEventListener('resize', f)
    const mq = window.matchMedia('(pointer: fine)'); mq.addEventListener?.('change', f)
    return () => { window.removeEventListener('resize', f); mq.removeEventListener?.('change', f) }
  }, [])
  return d
}
let DESKTOP = false
function actions(e: Entry): Act[] {
  const a: Act[] = []
  const m = e.mobile
  const D = DESKTOP
  const isMac = typeof navigator !== 'undefined' && /Macintosh|Mac OS X/.test(navigator.userAgent)
  if (D) {
    if (m) a.push({ ch: 'wa', label: 'WhatsApp Web', hint: 'Opens WhatsApp Web in a new tab, message typed', icon: '💬', href: 'https://web.whatsapp.com/send?phone=' + digits(m) + '&text=' + enc(e.msg), prefill: true, external: true })
    if (m) a.push({ ch: 'waapp', label: 'WhatsApp app', hint: 'Opens the WhatsApp desktop app, message typed', icon: '💬', href: 'whatsapp://send?phone=' + digits(m) + '&text=' + enc(e.msg), prefill: true, external: false })
    if (e.email) a.push({ ch: 'gmail', label: 'Gmail', hint: 'Opens Gmail compose in a new tab, subject + message filled', icon: '📧', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(e.email) + '&su=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: true })
    if (e.email) a.push({ ch: 'mailapp', label: 'Mail app', hint: 'Opens your default mail app, filled in', icon: '✉️', href: 'mailto:' + e.email + '?subject=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: false })
    if (m && isMac) a.push({ ch: 'sms', label: 'iMessage / SMS', hint: 'Opens Messages on this Mac, message typed', icon: '💬', href: 'sms:' + m + '?&body=' + enc(e.msg), prefill: true, external: false })
    if (e.ig) a.push({ ch: 'ig', label: 'Instagram DM', hint: 'Message copied; opens the DM in a new tab, paste it', icon: '📷', href: 'https://ig.me/m/' + e.ig, prefill: false, external: true })
    const fbD = fbId(e.fb)
    if (fbD) a.push({ ch: 'fb', label: 'Messenger', hint: 'Message copied; paste it in Messenger', icon: '👍', href: 'https://m.me/' + fbD, prefill: false, external: true })
    if (e.web) a.push({ ch: 'web', label: isArtist(e) ? 'Site / agency' : 'Website / booking', hint: 'Message copied; opens in a new tab', icon: '🔗', href: e.web, prefill: false, external: true })
    a.push({ ch: 'viber', label: 'Viber desktop', hint: 'Needs the Viber desktop app; opens with text, pick the contact', icon: '🟣', href: 'viber://forward?text=' + enc(e.msg), prefill: true, external: false })
    if (m) a.push({ ch: 'viberchat', label: 'Viber desktop: open chat', hint: 'Needs the Viber desktop app; paste the copied message', icon: '🟣', href: 'viber://chat?number=%2B' + digits(m), prefill: false, external: false })
    const telD = m || e.phone
    if (telD && isMac) a.push({ ch: 'call', label: 'Call (Mac)', hint: 'Calls via iPhone/FaceTime if linked; message copied', icon: '📞', href: 'tel:' + telD, prefill: false, external: false })
    return a
  }
  a.length = 0
  if (m) a.push({ ch: 'wa', label: 'WhatsApp', hint: 'Opens chat with message ready', icon: '💬', href: 'https://wa.me/' + digits(m) + '?text=' + enc(e.msg), prefill: true, external: true })
  if (m) a.push({ ch: 'sms', label: 'SMS / iMessage', hint: 'Opens text with message ready', icon: '✉️', href: 'sms:' + m + '?&body=' + enc(e.msg), prefill: true, external: false })
  if (e.email) a.push({ ch: 'email', label: 'Email', hint: 'Opens email with subject + message', icon: '📧', href: 'mailto:' + e.email + '?subject=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: false })
  a.push({ ch: 'viber', label: 'Viber: message ready', hint: 'Viber opens with the text; pick the contact', icon: '🟣', href: 'viber://forward?text=' + enc(e.msg), prefill: true, external: false })
  if (m) a.push({ ch: 'viberchat', label: 'Viber: open chat', hint: 'Opens chat, paste the copied message', icon: '🟣', href: 'viber://chat?number=%2B' + digits(m), prefill: false, external: false })
  if (e.ig) a.push({ ch: 'ig', label: 'Instagram DM', hint: 'Message copied, paste it in the DM', icon: '📷', href: 'https://ig.me/m/' + e.ig, prefill: false, external: true })
  const fb = fbId(e.fb)
  if (fb) a.push({ ch: 'fb', label: 'Messenger', hint: 'Message copied, paste it in Messenger', icon: '👍', href: 'https://m.me/' + fb, prefill: false, external: true })
  if (e.web) a.push({ ch: 'web', label: isArtist(e) ? 'Site / agency' : 'Website / booking', hint: 'Message copied, paste it in their form/chat', icon: '🔗', href: e.web, prefill: false, external: true })
  const tel = m || e.phone
  if (tel) a.push({ ch: 'call', label: 'Call', hint: 'Message copied for follow-up text', icon: '📞', href: 'tel:' + tel, prefill: false, external: false })
  if (e.phone && m && e.phone !== m) a.push({ ch: 'call', label: 'Call 1st number', hint: 'Message copied for follow-up text', icon: '📞', href: 'tel:' + e.phone, prefill: false, external: false })
  return a
}
const bestAct = (e: Entry): Act => { const a = actions(e); if (DESKTOP) { return a.find(x => x.ch === 'wa') || a.find(x => x.ch === 'gmail') || a.find(x => x.ch === 'ig') || a.find(x => x.ch === 'fb') || a.find(x => x.ch === 'web') || a[0] } return a.find(x => x.ch === 'wa') || a.find(x => x.ch === 'sms') || a.find(x => x.ch === 'email') || a.find(x => x.ch === 'ig') || a.find(x => x.ch === 'fb') || a.find(x => x.ch === 'web') || a.find(x => x.ch === 'viber')! }
type Send = (e: Entry, a: Act) => void
function goAct(e: Entry, a: Act, flash: (m: string) => void) {
  const ok = copySync(e.msg)
  flash(a.prefill ? (ok ? 'Opened with message ready · also copied' : 'Opened with message ready') : (ok ? 'Message copied — paste & send' : 'Could not copy: long-press the message to copy'))
  if (a.external) { const w = window.open(a.href, '_blank'); if (w) { try { w.opener = null } catch { /* ignore */ } } else window.open(a.href, '_blank', 'noopener') }
  else if (DESKTOP) { const l = document.createElement('a'); l.href = a.href; l.style.display = 'none'; document.body.appendChild(l); l.click(); window.setTimeout(() => l.remove(), 500) }
  else window.location.href = a.href
}
const actTone = (a: Act) => a.ch === 'wa' ? 'bg-[#25d366] text-white' : a.ch === 'ig' ? 'bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white' : a.ch === 'viber' || a.ch === 'viberchat' ? 'bg-[#7360f2] text-white' : a.prefill ? 'bg-clay text-white' : 'bg-surface text-ink border border-line'

const statusTone: Record<Status, string> = {
  'To contact': 'bg-surface/90 text-muted', Messaged: 'bg-sky-50 text-sky-700', Replied: 'bg-amber-50 text-amber-800', Quoted: 'bg-violet-50 text-violet-700', Booked: 'bg-emerald-50 text-emerald-700', 'Not a fit': 'bg-rose-50 text-rose-600',
}
const statusDot: Record<Status, string> = { 'To contact': 'bg-muted', Messaged: 'bg-sky-500', Replied: 'bg-amber-500', Quoted: 'bg-violet-500', Booked: 'bg-emerald-500', 'Not a fit': 'bg-rose-400' }
const statusChipOn: Record<Status, string> = { 'To contact': 'bg-stone-600 text-white border-stone-600', Messaged: 'bg-sky-600 text-white border-sky-600', Replied: 'bg-amber-500 text-white border-amber-500', Quoted: 'bg-violet-600 text-white border-violet-600', Booked: 'bg-emerald-600 text-white border-emerald-600', 'Not a fit': 'bg-rose-500 text-white border-rose-500' }
const statusBar: Record<Status, string> = { 'To contact': 'bg-muted', Messaged: 'bg-sky-500', Replied: 'bg-amber-500', Quoted: 'bg-violet-500', Booked: 'bg-emerald-500', 'Not a fit': 'bg-rose-400' }
const statusShort: Record<Status, string> = { 'To contact': 'To contact', Messaged: 'Messaged', Replied: 'Replied', Quoted: 'Quoted', Booked: 'Booked', 'Not a fit': 'Not a fit' }
const NOTE_KEY = 'studio-finder-dec17-notes'
const VIEW_KEY = 'studio-finder-dec17-view'
const ts = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(+d)) return ''; const same = d.toDateString() === new Date().toDateString(); return (same ? '' : d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' }) + ', ') + d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }) }
type View = 'cards' | 'list' | 'board'
type Pipe = { set: (id: string, v: Status) => void; note: (id: string) => string; setNote: (id: string, v: string) => void; at: (id: string) => string; justSaved: (id: string) => boolean }

// One-tap status chips: tap any status directly (no dropdown, no modal).
function StatusChips({ id, name, status, onSet, size = 'md' }: { id: string; name: string; status: Status; onSet: (id: string, v: Status) => void; size?: 'sm' | 'md' }) {
  return (
    <div role="group" aria-label={'Status for ' + name} data-chips={id} onClick={ev => ev.stopPropagation()} className={'flex gap-1.5 ' + (size === 'sm' ? 'flex-wrap' : 'overflow-x-auto no-scrollbar snap-row -mx-1 px-1')}>
      {STATUSES.map(s => {
        const on = s === status
        return <motion.button key={s} type="button" whileTap={{ scale: 0.92 }} data-st={s} data-testid="status-chip" aria-pressed={on} aria-label={statusShort[s] + ' for ' + name} onClick={ev => { ev.stopPropagation(); if (!on) { tap(); onSet(id, s) } }}
          className={'shrink-0 rounded-full border font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors ' + (size === 'sm' ? 'min-h-9 px-2.5 text-[12px]' : 'min-h-10 px-3 text-[12.5px]') + ' ' + (on ? statusChipOn[s] + ' shadow-sm' : 'bg-surface text-muted border-line hover:border-stone-400')}>
          {on ? <span aria-hidden>✓</span> : <span aria-hidden className={'w-1.5 h-1.5 rounded-full ' + statusDot[s]} />}{statusShort[s]}
        </motion.button>
      })}
    </div>
  )
}
function NoteBox({ id, pipe, rows = 2, compact }: { id: string; pipe: Pipe; rows?: number; compact?: boolean }) {
  const v = pipe.note(id)
  const at = pipe.at(id)
  return (
    <div onClick={ev => ev.stopPropagation()} className="w-full">
      <textarea data-note={id} data-testid="note" value={v} rows={rows} onChange={ev => pipe.setNote(id, ev.target.value)} placeholder={compact ? 'Note: quote, slot, deposit…' : 'Note: quote, slot, deposit, who you spoke to…'}
        className="w-full resize-y rounded-2xl bg-bone/70 border border-line px-3 py-2 text-[14px] leading-snug outline-none focus:border-clay focus:bg-surface transition" />
      <div className="mt-1 flex items-center justify-between text-[11.5px] text-muted"><span data-updated={id}>{at ? 'Updated ' + ts(at) : 'Not updated yet'}</span><AnimatePresence>{pipe.justSaved(id) && <motion.span key="s" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-emerald-600 font-semibold" data-savedtick={id} data-testid="saved-tick">Saved ✓</motion.span>}</AnimatePresence></div>
    </div>
  )
}

function Chip({ on, children, onClick, count }: { on?: boolean; children: React.ReactNode; onClick: () => void; count?: number }) {
  return <motion.button type="button" whileTap={{ scale: 0.94 }} transition={spring} onClick={onClick} aria-pressed={!!on}
    className={'shrink-0 min-h-11 px-4 rounded-full text-[14px] font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ' + (on ? 'bg-ink text-bone border-ink shadow-sm' : 'bg-surface/80 text-ink/85 border-line hover:border-stone-400')}>
    {children}{count !== undefined && <span className={'text-[11px] tabular-nums rounded-full px-1.5 ' + (on ? 'bg-surface/15' : 'bg-surface-2 text-muted')}>{count}</span>}
  </motion.button>
}
function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) { return <span className={'rounded-full px-2.5 py-1 text-[11.5px] font-medium ' + (tone || 'bg-surface-2 text-muted')}>{children}</span> }

export default function App() {
  const desktop = useDesktop()
  DESKTOP = desktop
  const [theme, toggleTheme] = useTheme()
  const [q, setQ] = useState('')
  const [preset, setPreset] = useState<string[]>([])
  const [areas, setAreas] = useState<string[]>([])
  const [type, setType] = useState('')
  const [maxP, setMaxP] = useState(PRICE_CAP)
  const [incUnpub, setIncUnpub] = useState(true)
  const [sort, setSort] = useState<'priority' | 'price' | 'distance' | 'az'>('priority')
  const [stFilter, setStFilter] = useState<'All' | Status>('All')
  const [panel, setPanel] = useState(false)
  const [sel, setSel] = useState<Entry | null>(null)
  const [toast, setToast] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [status, setStatus] = useState<Record<string, Status>>(() => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); const n: Record<string, Status> = {}; for (const [k, v] of Object.entries(o)) n[k] = norm(v as string); return n } catch { return {} } })
  const [notes, setNotes] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(NOTE_KEY) || '{}') } catch { return {} } })
  const [times, setTimes] = useState<Record<string, string>>({})
  const [savedTick, setSavedTick] = useState<Record<string, number>>({})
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
  const noteTimers = useRef<Record<string, number>>({})
  const setNote = (id: string, v: string) => {
    notesRef.current = { ...notesRef.current, [id]: v }; setNotes(notesRef.current)
    mergePending(id, { note: v }); saveLocal(statusRef.current)
    window.clearTimeout(noteTimers.current[id])
    noteTimers.current[id] = window.setTimeout(() => { sendPatch(id); markSaved(id) }, 600)
  }
  useEffect(() => { // flush note edits when leaving the page
    const f = () => { for (const id of Object.keys(noteTimers.current)) window.clearTimeout(noteTimers.current[id]); if (Object.keys(pending.current).length) flush() }
    window.addEventListener('pagehide', f); document.addEventListener('visibilitychange', f)
    return () => { window.removeEventListener('pagehide', f); document.removeEventListener('visibilitychange', f) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pipe: Pipe = { set: (id, v) => setSt(id, v), note: id => notes[id] || '', setNote, at: id => times[id] || '', justSaved: id => !!savedTick[id] }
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
  const artistOn = preset.includes('artist')
  const areaCount = (a: string) => DATA.filter(e => areaOf(e) === a && base(e, undefined, true)).length
  const nextUp = DATA.find(e => st(e.id) === 'To contact')
  const contacted = DATA.filter(e => st(e.id) !== 'To contact').length
  const replied = DATA.filter(e => ['Replied', 'Quoted', 'Booked'].includes(st(e.id))).length

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen pb-28 grain">
      <header className={'sticky top-0 z-30 transition-[background,box-shadow] duration-300 ' + (scrolled ? 'bg-bone/85 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,.06)]' : 'bg-transparent')} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-6xl mx-auto px-4 pt-3 pb-2 flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 shrink-0 pr-2"><span className="w-8 h-8 rounded-full bg-ink text-bone grid place-items-center text-sm">17</span><span className="font-serif text-lg">Shoot day</span></div>
          <label className="relative flex-1 min-w-0">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted text-lg leading-none">⌕</span>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search studios, photographers…" inputMode="search" aria-label="Search"
              className="w-full h-12 pl-10 pr-10 rounded-2xl bg-surface border border-line text-[16px] outline-none focus:border-clay focus:ring-4 focus:ring-clay/10 transition shadow-sm" />
            {q && <button aria-label="Clear search" onClick={() => setQ('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center text-muted">×</button>}
          </label>
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => { tap(); toggleTheme() }} data-testid="theme-toggle" aria-pressed={theme === 'dark'} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="shrink-0 h-12 w-12 rounded-2xl border border-line bg-surface grid place-items-center text-base">
            <span aria-hidden>{theme === 'dark' ? '☾' : '☀'}</span>
          </motion.button>
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => setPanel(p => !p)} aria-expanded={panel}
            className={'relative shrink-0 h-12 px-4 rounded-2xl border text-sm font-medium flex items-center gap-2 ' + (panel || advanced ? 'bg-ink text-bone border-ink' : 'bg-surface border-line')}>
            <span aria-hidden>⚙︎</span><span className="hidden sm:inline">Filters</span>{advanced > 0 && <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-clay text-white text-[11px] grid place-items-center">{advanced}</span>}
          </motion.button>
        </div>
        <div className="max-w-6xl mx-auto">
          <div className="flex gap-2 overflow-x-auto no-scrollbar snap-row px-4 pb-3 fade-mask">
            {PRESETS.map(p => <Chip key={p.id} on={preset.includes(p.id)} onClick={() => togglePreset(p.id)} count={presetCount(p)}><span aria-hidden>{p.icon}</span>{p.label}</Chip>)}
            {active > 0 && <Chip onClick={reset}><span className="text-clay">Clear all</span></Chip>}
            <span className="shrink-0 w-6" />
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-2.5 flex items-center gap-2" data-areabar>
          <span className="hidden sm:inline text-[11px] uppercase tracking-wider text-muted shrink-0">Area</span>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1" role="group" aria-label="Filter by area">
            <button data-area="All" aria-pressed={!areas.length} onClick={() => setAreas([])} className={'shrink-0 min-h-9 px-3 rounded-full text-[13px] font-medium border transition-colors ' + (!areas.length ? 'bg-clay text-white border-clay' : 'bg-surface/80 text-ink/85 border-line')}>All areas</button>
            {AREAS.map(a => <button key={a} data-area={a} aria-pressed={areas.includes(a)} onClick={() => setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])}
              className={'shrink-0 min-h-9 px-3 rounded-full text-[13px] font-medium border transition-colors inline-flex items-center gap-1.5 ' + (areas.includes(a) ? 'bg-clay text-white border-clay' : 'bg-surface/80 text-ink/85 border-line')}>
              {a === 'BGC' ? 'BGC' : a}<span className={'text-[11px] tabular-nums rounded-full px-1.5 ' + (areas.includes(a) ? 'bg-surface/20' : 'bg-surface-2 text-muted')}>{areaCount(a)}</span></button>)}
          </div>
          <label className="shrink-0 flex items-center">
            <span className="sr-only">Sort</span>
            <select data-sort value={sort} onChange={e => setSort(e.target.value as typeof sort)} aria-label="Sort" className="h-9 rounded-full border border-line bg-surface px-3 text-ink text-[13px] font-medium">
              <option value="priority">Sort: Priority</option><option value="distance">Sort: Nearest</option><option value="price">Sort: Cheapest</option><option value="az">Sort: A–Z</option>
            </select></label>
        </div>
        <AnimatePresence initial={false}>
          {panel && (
            <motion.div key="panel" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
              <div className="max-w-6xl mx-auto px-4 pb-3">
                <div className="rounded-3xl bg-surface border border-line p-4 space-y-4 shadow-sm">
                  <Group title="Area"><Chip on={!areas.length} onClick={() => setAreas([])}>All</Chip>{AREAS.map(a => <Chip key={a} on={areas.includes(a)} count={areaCount(a)} onClick={() => setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])}>{a}</Chip>)}</Group>
                  <Group title="Type"><Chip on={!type} onClick={() => setType('')}>Any</Chip>{TYPES.map(t => <Chip key={t.id} on={type === t.id} onClick={() => setType(type === t.id ? '' : t.id)}>{t.label}</Chip>)}</Group>
                  <div>
                    <div className="flex justify-between text-sm mb-1"><span className="text-muted">Max published price · 3–4 hrs</span><b className="tabular-nums">{maxP >= PRICE_CAP ? 'Any' : fmt(maxP)}</b></div>
                    <input type="range" min={2000} max={PRICE_CAP} step={500} value={maxP} onChange={e => setMaxP(+e.target.value)} className="w-full h-10" aria-label="Maximum price" />
                    <label className="flex items-center gap-3 text-sm min-h-11"><input type="checkbox" checked={incUnpub} onChange={e => setIncUnpub(e.target.checked)} className="w-5 h-5 accent-clay" /> Keep places that don't publish a price</label>
                  </div>
                  <Group title="Status">{(['All', ...STATUSES] as const).map(s => <Chip key={s} on={stFilter === s} onClick={() => setStFilter(s)}>{s}</Chip>)}</Group>
                  <div className="flex justify-between pt-1"><button onClick={reset} className="min-h-11 px-2 text-sm text-clay font-medium">Clear all</button><button onClick={() => setPanel(false)} className="min-h-11 px-5 rounded-full bg-ink text-bone text-sm font-medium">Show {list.length}</button></div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="max-w-6xl mx-auto px-4">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }} className="pt-4 sm:pt-8">
          <div className="text-[12px] tracking-[0.18em] uppercase text-clay font-semibold">Thu 17 Dec 2026 · 1–10 PM</div>
          <h1 className="mt-2 font-serif text-[34px] leading-[1.05] sm:text-6xl tracking-tight">Portrait &amp; full-body<br className="hidden sm:block" /> <em className="text-clay not-italic sm:italic">editorial shoot</em></h1>
          <p className="mt-3 text-muted text-[15px] sm:text-[17px] max-w-2xl leading-relaxed">Near St. Luke's BGC. Under ₱50k for hair, makeup and photographer. Nothing has been sent: every button opens your own app.</p>
          <ol className="mt-5 grid grid-cols-3 gap-2 max-w-xl">
            {[['1', 'Pick', 'Filter & open a card'], ['2', 'Copy', 'Taglish message ready'], ['3', 'Send & mark', 'WhatsApp / call, set status']].map(([n, t, d]) => (
              <li key={n} className="rounded-2xl bg-surface/70 border border-line p-3"><div className="text-clay font-serif text-xl leading-none">{n}</div><div className="mt-1 font-semibold text-[14px]">{t}</div><div className="text-[12px] text-muted leading-snug">{d}</div></li>
            ))}
          </ol>
          <div className="mt-5 rounded-[24px] bg-surface/75 border border-line p-3 sm:p-4 shadow-sm" data-board>
            <div className="flex items-baseline justify-between gap-3 px-1">
              <div className="text-[12px] uppercase tracking-[0.16em] text-clay font-semibold">Outreach progress</div>
              <div className="text-[13px] text-muted tabular-nums" data-progress><b className="text-ink text-[15px]">{contacted}/{DATA.length}</b> contacted · {replied} replied+</div>
            </div>
            <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
              {STATUSES.map(sx => counts.find(c => c[0] === sx)![1] > 0 && <motion.div key={sx} layout className={statusBar[sx]} initial={false} animate={{ width: (counts.find(c => c[0] === sx)![1] / DATA.length * 100) + '%' }} transition={spring} />)}
            </div>
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar snap-row -mx-1 px-1 pb-0.5" role="tablist" aria-label="Filter by status">
            <motion.button whileTap={{ scale: 0.95 }} role="tab" aria-selected={stFilter === 'All'} onClick={() => setStFilter('All')} className={'shrink-0 min-w-[72px] min-h-11 rounded-2xl px-3.5 py-2 text-left border transition-colors ' + (stFilter === 'All' ? 'border-ink bg-surface' : 'border-line bg-surface/60')}>
              <div className="text-[12px] text-muted">All</div><div className="text-2xl font-semibold tabular-nums leading-tight">{DATA.length}</div>
            </motion.button>
            {counts.map(([s, n]) => (
              <motion.button whileTap={{ scale: 0.95 }} key={s} onClick={() => setStFilter(stFilter === s ? 'All' : s)} className={'shrink-0 min-w-[92px] min-h-11 rounded-2xl px-3.5 py-2.5 text-left border transition-colors ' + (stFilter === s ? 'border-ink bg-surface' : 'border-line bg-surface/60')}>
                <div className="flex items-center gap-1.5 text-[12px] text-muted"><span className={'w-2 h-2 rounded-full ' + statusDot[s]} />{s}</div>
                <div className="text-2xl font-semibold tabular-nums leading-tight">{n}</div>
              </motion.button>
            ))}
          </div>
          </div>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-surface/70 border border-line px-3 py-1.5 text-[12.5px] text-muted" role="status" aria-live="polite" data-sync={syncState}>
            <span className={'w-2 h-2 rounded-full ' + (syncState === 'saved' || syncState === 'synced' ? 'bg-emerald-500' : syncState === 'offline' ? 'bg-rose-400' : 'bg-amber-400 animate-pulse')} />
            {{ loading: 'Loading synced statuses…', synced: 'Synced across your devices ✓', saving: 'Saving…', saved: 'Saved ✓', retrying: 'Retrying…', offline: sb ? 'Offline: saved on this device, will sync when back online' : 'Saved on this device only' }[syncState]}
          </div>
          {nextUp && <button onClick={() => setSel(nextUp)} className="mt-3 w-full sm:w-auto min-h-12 rounded-2xl bg-ink text-bone px-5 text-left flex items-center justify-between gap-4"><span className="text-[14px]"><span className="text-bone/60">Next to contact · </span>#{nextUp.order} {short(nextUp.name)}</span><span>→</span></button>}
        </motion.section>

        <section className="mt-8 rounded-[28px] bg-ink text-bone p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-3"><h2 className="font-serif text-2xl">Top 12 · copy &amp; go</h2><span className="text-[12px] text-bone/50">priority order</span></div>
          <ol className="mt-4 grid gap-2 md:grid-cols-2">
            {DATA.slice(0, 12).map(e => (
              <li key={e.id} className="flex items-center gap-2 rounded-2xl bg-surface/[.06] hover:bg-surface/10 transition p-1.5 pl-3">
                <span className={'w-2 h-2 rounded-full shrink-0 ' + statusDot[st(e.id)]} />
                <button onClick={() => setSel(e)} className="flex-1 min-w-0 min-h-11 text-left"><div className="truncate font-medium text-[15px]"><span className="text-bone/40 tabular-nums mr-1.5">{e.order}</span>{short(e.name)}</div><div className="truncate text-[12px] text-bone/55">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area}{isArtist(e) ? ' · Artist-led' : ''}</div></button>
                <motion.button whileTap={{ scale: 0.92 }} onClick={() => doCopy(e)} className="h-11 px-4 rounded-xl bg-bone text-ink text-sm font-semibold shrink-0">Copy</motion.button>
              </li>
            ))}
          </ol>
        </section>

        {artistOn && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-3xl bg-blush border border-clay/15 p-4 sm:p-5">
            <div className="font-serif text-xl">🎨 Artist-led photographers &amp; spaces</div>
            <p className="text-[14px] text-ink/85 mt-1 leading-relaxed">Editorial, Vogue-PH-level names and artist spaces. Rates aren't published, so inquire via their site, Instagram or agency (Artu Nepomuceno books through Artists &amp; Company). Expect a quote back, not an instant booking.</p>
          </motion.div>
        )}

        <div className="mt-8 mb-4 flex items-end justify-between gap-3">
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
            {([['cards', '▦ Cards'], ['list', '☰ List'], ['board', '▥ Board']] as const).map(([v, l]) => (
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
            <button onClick={reset} className="mt-5 min-h-12 px-6 rounded-full bg-ink text-bone font-medium">Clear all filters</button>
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
            <AnimatePresence mode="popLayout" initial={true}>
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

      <AnimatePresence>{sel && <Sheet key={sel.id} onSend={send} e={sel} status={st(sel.id)} pipe={pipe} onClose={() => setSel(null)} onCopy={() => doCopy(sel)} />}</AnimatePresence>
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

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="text-[12px] uppercase tracking-wider text-muted mb-2">{title}</div><div className="flex gap-2 overflow-x-auto no-scrollbar snap-row -mx-1 px-1">{children}</div></div>
}

function Card({ e, i, status, pipe, onOpen, onCopy, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onCopy: () => void; onSend: Send }) {
  const desktop = useDesktop(); DESKTOP = desktop
  const best = bestAct(e)
  const quick = actions(e).filter(a => a.ch !== 'call' && a.ch !== best.ch && !((a.ch === 'viberchat' || a.ch === 'viber') && !desktop) && !(desktop && a.ch === 'viberchat')).slice(0, desktop ? 6 : 4)
  return (
    <motion.article layout layoutId={'card-' + e.id} data-testid="card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: Math.min(i, 9) * 0.035, ease: EASE_LUX } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      onClick={onOpen} className="group cursor-pointer overflow-hidden rounded-[26px] bg-surface border border-line shadow-[0_1px_2px_rgba(0,0,0,.04)] hover:shadow-[0_18px_40px_-18px_rgba(60,40,20,.35)] transition-shadow flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-sand to-blush">
        {e.imgs[0] ? <img src={e.imgs[0]} alt={e.name + ' (photo from their own site)'} loading="lazy" decoding="async" className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.04]" />
          : <div className="w-full h-full grid place-items-center p-6 text-center"><div><div className="font-serif text-2xl text-ink/70 leading-tight">{short(e.name)}</div><div className="mt-2 text-[12px] uppercase tracking-widest text-ink/40">{isArtist(e) ? 'Artist-led' : e.kind}</div></div></div>}
        {e.imgs[0] && <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />}
        <span className="absolute top-3 left-3 bg-surface/95 backdrop-blur text-[12px] font-semibold rounded-full px-2.5 py-1 shadow-sm">#{e.order}</span>
        <span className={'absolute top-3 right-3 text-[12px] font-medium rounded-full px-2.5 py-1 backdrop-blur flex items-center gap-1.5 shadow-sm ' + statusTone[status]}><span className={'w-1.5 h-1.5 rounded-full ' + statusDot[status]} />{status}</span>
        <span className="absolute left-3 bottom-3 bg-surface text-ink text-[13px] font-semibold rounded-full px-3 py-1.5 shadow">{priceShort(e)}</span>
        <span data-km={e.id} className={'absolute right-3 bottom-3 text-[12px] font-medium rounded-full px-2 py-0.5 ' + (e.imgs[0] ? 'text-white drop-shadow' : 'text-ink/50')}>{e.km !== undefined ? '≈ ' + e.km + ' km est.' : '— km'}</span>
      </div>
      <div className="p-4 sm:p-5 flex flex-col gap-2.5 flex-1">
        <div className="flex flex-wrap gap-1.5">
          {isArtist(e) && <Tag tone="bg-blush text-clay">🎨 Artist-led</Tag>}
          {isBespoke(e) && <Tag tone="bg-violet-50 text-violet-700">💎 All-in bespoke</Tag>}
          <HmuaBadge e={e} />
          <Tag>{e.area === 'Any' ? 'Any area' : e.area}</Tag><Tag>{e.kind}</Tag>
          {e.hmua_note && hmuaOf(e) !== 'unknown' && <p className="basis-full text-[12px] text-muted leading-snug line-clamp-2" data-hmuanote={e.id}>💄 {e.hmua_note}</p>}
          {e.window === 'full' && <Tag tone="bg-sage text-emerald-800">Open 1–10 PM</Tag>}
          {e.window === 'partial' && <Tag tone="bg-amber-50 text-amber-800">{e.windowNote}</Tag>}
          {e.id === 'jb' && <Tag tone="bg-rose-50 text-rose-700">⚠ Numbers unverified</Tag>}
        </div>
        <h3 className="font-serif text-[22px] leading-tight tracking-tight">{e.name}</h3>
        <p className="text-[14px] text-muted line-clamp-2 leading-relaxed">{e.what}</p>
        {isArtist(e) && e.pnum === undefined && <p className="text-[12.5px] text-clay">Rates not published: inquire via site / agency.</p>}
        <div className="mt-auto pt-2 flex gap-2">
          <motion.button whileTap={{ scale: 0.96 }} onClick={ev => { ev.stopPropagation(); onCopy() }} className="flex-1 h-12 rounded-2xl bg-ink text-bone font-semibold text-[15px]">Copy message</motion.button>
          {e.mobile ? <motion.a whileTap={{ scale: 0.92 }} onClick={ev => { ev.stopPropagation(); onCopy() }} href={waHref(e)} target="_blank" rel="noopener noreferrer" className="h-12 w-12 rounded-2xl bg-[#25d366] text-white grid place-items-center text-lg" aria-label={'WhatsApp ' + e.name}>💬</motion.a>
            : <button className="h-12 px-4 rounded-2xl border border-line text-ink/85 text-[14px] font-medium" onClick={ev => { ev.stopPropagation(); onOpen() }}>Details</button>}
        </div>
        <div className="pt-1" onClick={ev => ev.stopPropagation()}>
          <div className="text-[11px] uppercase tracking-wider text-muted mb-1.5">One-tap send · you press send</div>
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => onSend(e, best)} className={'w-full min-h-12 rounded-2xl px-4 flex items-center justify-between gap-2 font-semibold text-[15px] ' + actTone(best)}>
            <span className="truncate"><span aria-hidden className="mr-1.5">{best.icon}</span>Send via {best.label}</span><span className="text-[11px] font-medium opacity-80 shrink-0">{best.prefill ? 'ready to send' : 'copy + open'}</span>
          </motion.button>
          <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar snap-row">
            {quick.map(a => <motion.button key={a.ch} whileTap={{ scale: 0.94 }} onClick={() => onSend(e, a)} title={a.hint} className="shrink-0 min-h-11 px-3.5 rounded-full bg-bone border border-line text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"><span aria-hidden>{a.icon}</span>{a.label.replace('Viber: ', 'Viber ')}</motion.button>)}
          </div>
        </div>
        <div className="pt-2 mt-1 border-t border-line" onClick={ev => ev.stopPropagation()}>
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[11px] uppercase tracking-wider text-muted">Status · tap to change</div>
            <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-emerald-600 font-semibold" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</motion.span>}</AnimatePresence>
          </div>
          <StatusChips id={e.id} name={e.name} status={status} onSet={pipe.set} />
          <details className="mt-2 group/n">
            <summary className="cursor-pointer list-none min-h-9 flex items-center gap-1.5 text-[12.5px] text-muted"><span className="transition group-open/n:rotate-90">›</span>{pipe.note(e.id) ? <span className="truncate text-ink/85">📝 {pipe.note(e.id)}</span> : <span>Add note (quote, slot, deposit)</span>}</summary>
            <div className="pt-1.5"><NoteBox id={e.id} pipe={pipe} compact /></div>
          </details>
        </div>
      </div>
    </motion.article>
  )
}

function ListRow({ e, i, status, pipe, onOpen, onSend }: { e: Entry; i: number; status: Status; pipe: Pipe; onOpen: () => void; onSend: Send }) {
  const desktop = useDesktop(); DESKTOP = desktop
  const best = bestAct(e)
  const idx = STATUSES.indexOf(status)
  const next: Status | null = status === 'To contact' ? 'Messaged' : status === 'Messaged' ? 'Replied' : status === 'Replied' ? 'Quoted' : status === 'Quoted' ? 'Booked' : null
  void idx
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.25, delay: Math.min(i, 12) * 0.015 } }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
      data-row={e.id} className="rounded-[22px] bg-surface border border-line p-3 sm:p-3.5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex items-center gap-2.5">
        <span className={'w-2.5 h-2.5 rounded-full shrink-0 ' + statusDot[status]} aria-hidden />
        <button onClick={onOpen} className="flex-1 min-w-0 text-left">
          <div className="truncate font-semibold text-[15px]"><span className="text-muted tabular-nums mr-1.5">{e.order}</span>{short(e.name)}</div>
          <div className="truncate text-[12px] text-muted">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}{hmuaLabel(e) ? ' · ' + hmuaLabel(e).replace('💄 ', '') : ''} · <span className="font-medium text-muted">{status}</span>{pipe.note(e.id) ? ' · 📝 ' + pipe.note(e.id) : ''}</div>
        </button>
        <AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-emerald-600 font-semibold shrink-0" data-savedtick={e.id} data-testid="saved-tick">✓</motion.span>}</AnimatePresence>
        {status === 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => onSend(e, best)} title={best.hint} aria-label={'Send via ' + best.label + ' to ' + e.name} className={'shrink-0 h-10 px-3 rounded-full text-[13px] font-semibold ' + actTone(best)}><span aria-hidden>{best.icon}</span> Send</motion.button>}
        {next && status !== 'To contact' && <motion.button whileTap={{ scale: 0.94 }} onClick={() => pipe.set(e.id, next)} className="shrink-0 h-10 px-3 rounded-full bg-ink text-bone text-[13px] font-semibold" aria-label={'Move ' + e.name + ' to ' + next}>→ {next}</motion.button>}
      </div>
      <div className="mt-2.5"><StatusChips id={e.id} name={e.name} status={status} onSet={pipe.set} size="sm" /></div>
      <details className="mt-1.5 group/n" onClick={ev => ev.stopPropagation()}>
        <summary className="cursor-pointer list-none min-h-8 flex items-center gap-1.5 text-[12.5px] text-muted"><span className="transition group-open/n:rotate-90">›</span>{pipe.note(e.id) ? <span className="truncate text-ink/85">📝 {pipe.note(e.id)}</span> : <span>Add note (quote, slot, deposit)</span>}</summary>
        <div className="pt-1.5"><NoteBox id={e.id} pipe={pipe} compact /></div>
      </details>
    </motion.div>
  )
}

function Board({ list, st, pipe, onOpen, onSend }: { list: Entry[]; st: (id: string) => Status; pipe: Pipe; onOpen: (e: Entry) => void; onSend: Send }) {
  const desktop = useDesktop(); DESKTOP = desktop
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
                    <motion.div layout key={e.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring} className="rounded-2xl bg-surface border border-line p-3 shadow-sm" data-bcard={e.id}>
                      <button onClick={() => onOpen(e)} className="w-full text-left"><div className="font-semibold text-[14px] leading-tight"><span className="text-muted tabular-nums mr-1">{e.order}</span>{short(e.name)}</div><div className="text-[12px] text-muted mt-0.5">{priceShort(e)} · {e.area === 'Any' ? 'Any area' : e.area} · {kmLabel(e)}</div></button>
                      {pipe.note(e.id) && <div className="mt-1.5 text-[12px] text-muted bg-bone/70 rounded-xl px-2 py-1 line-clamp-2">📝 {pipe.note(e.id)}</div>}
                      <div className="mt-2 flex items-center gap-1.5">
                        {cur === 'To contact' && <button onClick={() => onSend(e, bestAct(e))} className={'h-9 px-3 rounded-full text-[12.5px] font-semibold ' + actTone(bestAct(e))}>Send</button>}
                        {fwd && <button onClick={() => pipe.set(e.id, fwd)} className="h-9 px-3 rounded-full bg-ink text-bone text-[12.5px] font-semibold">→ {fwd}</button>}
                        {cur !== 'Not a fit' && cur !== 'Booked' && <button onClick={() => pipe.set(e.id, 'Not a fit')} className="h-9 px-2.5 rounded-full border border-line text-[12.5px] text-muted">Not a fit</button>}
                        {pipe.justSaved(e.id) && <span className="text-[11.5px] text-emerald-600 font-semibold ml-auto" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</span>}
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

function Sheet({ e, status, pipe, onClose, onCopy, onSend }: { e: Entry; status: Status; pipe: Pipe; onClose: () => void; onCopy: () => void; onSend: Send }) {
  const desktop = useDesktop(); DESKTOP = desktop
  const best = bestAct(e)
  const controls = useDragControls()
  const tel = e.mobile || e.phone
  const onEnd = (_: unknown, info: PanInfo) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose() }
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center" role="dialog" aria-modal="true" aria-label={e.name}>
      <motion.div className="absolute inset-0 bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div layout layoutId={'card-' + e.id} drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} onDragEnd={onEnd}
        initial={{ opacity: 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '100%' }} transition={spring}
        className="relative w-full md:max-w-2xl max-h-[93vh] md:max-h-[88vh] flex flex-col bg-bone rounded-t-[30px] md:rounded-[30px] shadow-2xl overflow-hidden">
        <div onPointerDown={ev => controls.start(ev)} className="touch-none cursor-grab active:cursor-grabbing shrink-0 pt-2.5 pb-2 px-4 flex items-center justify-between">
          <span className="w-11" />
          <span className="w-10 h-1.5 rounded-full bg-muted" aria-hidden />
          <button onClick={onClose} aria-label="Close" className="w-11 h-11 rounded-full bg-surface border border-line text-xl grid place-items-center">×</button>
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1">
          {e.imgs.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4">
              {e.imgs.map(s => <img key={s} src={s} alt={e.name + ' photo'} className="snap-center shrink-0 w-[90%] md:w-[72%] aspect-[4/3] object-cover rounded-3xl" />)}
            </div>
          )}
          <div className="p-5 space-y-5">
            <div>
              <div className="flex flex-wrap gap-1.5"><Tag tone="bg-ink text-bone">#{e.order} priority</Tag>{isArtist(e) && <Tag tone="bg-blush text-clay">🎨 Artist-led</Tag>}{isBespoke(e) && <Tag tone="bg-violet-50 text-violet-700">💎 All-in bespoke</Tag>}<HmuaBadge e={e} /><Tag>{e.area === 'Any' ? 'Any area' : e.area}</Tag><Tag>{e.kind}</Tag><Tag>{e.tier}</Tag>
                {e.window === 'full' && <Tag tone="bg-sage text-emerald-800">Open 1–10 PM</Tag>}{e.window === 'partial' && <Tag tone="bg-amber-50 text-amber-800">{e.windowNote}</Tag>}</div>
              <h2 className="mt-3 font-serif text-[30px] leading-tight tracking-tight">{e.name}</h2>
              <div className="mt-2 text-[17px] font-semibold">{e.price}</div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                <div className="rounded-2xl bg-surface p-3"><dt className="text-muted">Distance</dt><dd className="font-medium">{e.km !== undefined ? '≈ ' + e.km + ' km from St. Luke\'s BGC (estimate)' : '— (distance not estimated)'}</dd></div>
                <div className="rounded-2xl bg-surface p-3"><dt className="text-muted">Hours</dt><dd className="font-medium">{e.hours}</dd></div>
              </dl>
            </div>
            {e.hmua_note && <div className="rounded-2xl bg-pink-50/70 border border-pink-100 text-[14px] p-3.5 leading-relaxed" data-hmuanote-sheet={e.id}><div className="text-[11px] tracking-widest font-semibold text-pink-700 mb-1">HAIR &amp; MAKEUP (HMUA){hmuaLabel(e) ? ' · ' + hmuaLabel(e).replace('💄 ', '').toUpperCase() : ' · NOT CONFIRMED'}</div><div className="text-ink/85">{e.hmua_note}</div>{e.hmua_src && <a href={e.hmua_src} target="_blank" rel="noopener noreferrer" className="text-[12px] text-clay underline break-all">Source</a>}</div>}
            {e.flag && <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-[14px] p-3.5 leading-relaxed">⚠ {e.flag}</div>}
            {isArtist(e) && e.pnum === undefined && <div className="rounded-2xl bg-blush text-clay text-[14px] p-3.5">Rates aren't published. Inquire via their site, Instagram or agency.</div>}
            <p className="text-[15px] text-ink/85 leading-7">{e.what}</p>
            <div className="rounded-3xl bg-surface border border-line p-4">
              <div className="text-[11px] tracking-widest font-semibold text-muted mb-1.5">READY MESSAGE · TAGLISH</div>
              <p className="text-[15.5px] leading-7 select-text">{e.msg}</p>
            </div>
            <div>
              <div className="text-[11px] tracking-widest font-semibold text-muted mb-1">SEND MESSAGE · ONE TAP</div>
              <p className="text-[12.5px] text-muted mb-2.5">Every button copies your message first. WhatsApp, SMS and Email open with it already typed. You always press send yourself.</p>
              <div className="grid gap-2">
                {actions(e).map(a => <motion.button whileTap={{ scale: 0.97 }} key={a.label} onClick={() => onSend(e, a)}
                  className={'min-h-14 rounded-2xl flex items-center gap-3 px-4 text-left ' + (a.ch === best.ch ? actTone(a) + ' shadow-sm' : a.ch === 'wa' || a.ch === 'ig' || a.ch === 'viber' ? actTone(a) : 'bg-surface border border-line')}>
                  <span aria-hidden className="text-xl">{a.icon}</span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-[15px]">{a.label}{a.ch === best.ch ? ' · best' : ''}</span><span className="block text-[12px] opacity-75 truncate">{a.hint}</span></span>
                  <span aria-hidden className="opacity-60">↗</span>
                </motion.button>)}
              </div>
              {!(e.mobile || e.email) && <p className="mt-2.5 text-[13px] text-clay">No WhatsApp, SMS or email on file: use Viber (message ready) or Instagram/website (message copied, paste it).</p>}
            </div>
            <div>
              <div className="text-[11px] tracking-widest font-semibold text-muted mb-2">STATUS · SYNCED ACROSS YOUR DEVICES</div>
              <StatusChips id={e.id} name={e.name} status={status} onSet={pipe.set} />
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5"><div className="text-[11px] tracking-widest font-semibold text-muted">NOTES · QUOTE, SLOT, DEPOSIT</div><AnimatePresence>{pipe.justSaved(e.id) && <motion.span key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11.5px] text-emerald-600 font-semibold" data-savedtick={e.id} data-testid="saved-tick">Saved ✓</motion.span>}</AnimatePresence></div>
                <NoteBox id={e.id} pipe={pipe} rows={3} />
              </div>
            </div>
            <p className="text-[12px] text-muted break-words pb-2">Source: {e.src}</p>
          </div>
        </div>
        <div className="shrink-0 border-t border-line bg-bone/95 backdrop-blur px-3 pt-3 flex gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
          {tel && !(desktop && !/Macintosh|Mac OS X/.test(navigator.userAgent)) ? <motion.button whileTap={{ scale: 0.95 }} onClick={() => onSend(e, actions(e).find(a => a.ch === 'call')!)} className="h-12 px-4 rounded-2xl bg-surface border border-line font-semibold text-[15px]">📞 Call</motion.button> : null}
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => onSend(e, best)} className={'h-12 flex-1 min-w-0 rounded-2xl font-semibold text-[15px] px-3 truncate ' + actTone(best)}><span aria-hidden>{best.icon}</span> Send via {best.label}</motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={onCopy} className="h-12 px-4 rounded-2xl bg-ink text-bone font-semibold text-[15px]">Copy</motion.button>
        </div>
      </motion.div>
    </div>
  )
}

function Chart({ onPick }: { onPick: (e: Entry) => void }) {
  const pts = DATA.filter(e => e.pnum !== undefined && e.km !== undefined && (e.kind === 'All-in' || e.kind === 'Rental'))
  const [hot, setHot] = useState<Entry | null>(null)
  const W = 640, H = 340, L = 52, R = 16, T = 16, B = 44
  const x0 = 4, x1 = 10, y1 = 20000
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R)
  const Y = (v: number) => H - B - (v / y1) * (H - T - B)
  const seen: Record<string, number> = {}
  const placed = pts.map(e => { const k = e.km + ':' + e.pnum; const n = seen[k] = (seen[k] ?? -1) + 1; return { e, cx: X(e.km!) + n * 13, cy: Y(e.pnum!) } })
  return (
    <section className="mt-14">
      <h2 className="font-serif text-2xl sm:text-3xl">Price vs distance</h2>
      <p className="text-[14px] text-muted mt-1 max-w-2xl">Published price for 3–4 hrs against estimated km from St. Luke's BGC. Bottom-left is cheap and close. Dots with identical values are nudged apart. Tap a dot.</p>
      <div className="mt-4 rounded-[28px] bg-surface border border-line p-3 sm:p-5">
        <svg viewBox={'0 0 ' + W + ' ' + H} className="w-full h-auto" role="img" aria-label="Scatter chart of price versus distance">
          <rect x={L} y={Y(10000)} width={X(7) - L} height={H - B - Y(10000)} fill="#e3eadf" opacity=".6" rx="8" />
          {[0, 5000, 10000, 15000, 20000].map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#efe9e2" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="#a8a29e">{v ? '₱' + v / 1000 + 'k' : '0'}</text></g>)}
          {[4, 5, 6, 7, 8, 9, 10].map(v => <text key={v} x={X(v)} y={H - B + 18} textAnchor="middle" fontSize="11" fill="#a8a29e">{v}</text>)}
          <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#78716c">km from St. Luke's BGC (est.)</text>
          {placed.map(({ e, cx, cy }) => (
            <g key={e.id} onClick={() => setHot(e)} className="cursor-pointer" role="button" tabIndex={0} aria-label={short(e.name)} onKeyDown={k => { if (k.key === 'Enter') setHot(e) }}>
              <circle cx={cx} cy={cy} r={18} fill="transparent" />
              <circle cx={cx} cy={cy} r={hot?.id === e.id ? 10 : 7} fill={e.kind === 'All-in' ? '#a5533a' : '#1d1a17'} fillOpacity=".88" stroke="#fff" strokeWidth="2.5" style={{ transition: 'r .2s' }} />
            </g>
          ))}
        </svg>
        <div className="flex gap-4 text-[12px] text-muted px-2"><span><b className="text-clay">●</b> All-in</span><span><b>●</b> Rental only</span><span className="ml-auto">Green zone: ≤ ₱10k, ≤ 7 km</span></div>
        <div className="mt-3 min-h-14 rounded-2xl bg-bone p-3 flex items-center justify-between gap-3">
          {hot ? <><div className="min-w-0"><div className="font-semibold truncate">{short(hot.name)}</div><div className="text-[12px] text-muted truncate">≈ {hot.km} km · {hot.price}</div></div><button onClick={() => onPick(hot)} className="h-11 px-5 rounded-full bg-ink text-bone text-sm shrink-0">Open</button></>
            : <span className="text-[14px] text-muted">Tap a dot to see the place.</span>}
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
    <section className="mt-14">
      <h2 className="font-serif text-2xl sm:text-3xl">Next time: automated sending</h2>
      <p className="text-[14px] text-muted mt-1 max-w-2xl">Today you copy and tap. Next time these could send for you. None of it is connected, and each step needs Berna's one-tap OK first.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(s => (
          <div key={s.n} className="rounded-[24px] bg-surface/80 border border-line p-5 flex flex-col gap-2">
            <div className="font-serif text-3xl text-clay leading-none">{s.n}</div>
            <div className="font-semibold">{s.t}</div>
            <div className="text-[14px] text-muted leading-relaxed">{s.d}</div>
            <div className="text-[12px] rounded-xl bg-amber-50 text-amber-900 p-2.5 leading-snug">💸 {s.fee}</div>
            <div className="mt-auto pt-1 text-[12px] font-semibold text-clay">Needs Berna's one-tap OK</div>
          </div>
        ))}
      </div>
    </section>
  )
}
