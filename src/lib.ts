import { useEffect, useState } from 'react'
import raw from './data.json'
import { STATUSES, type Entry, type Status } from './types'

export const DATA = raw as Entry[]
export const AREAS = ['BGC', 'Makati', 'Pasig', 'Other']
// Area buckets for the chips: BGC / Makati / Pasig by the entry's area; everything else (Pasay, "Any" = travels to you) is Other.
export const areaOf = (e: Entry) => (e.area === 'BGC' || e.area === 'Makati' || e.area === 'Pasig') ? e.area : 'Other'
export const isBespoke = (e: Entry) => (e.tags || []).includes('all-in-bespoke')
// HMUA (hair & makeup): entry.hmua is 'included' | 'addon' | 'none' | 'unknown' (missing = unknown, badge hidden).
export const hmuaOf = (e: Entry): 'included' | 'addon' | 'none' | 'unknown' => { const h = String(e.hmua ?? '').toLowerCase().trim(); if (/^(included|yes|incl)/.test(h) || h === 'true') return 'included'; if (/^(add|extra|optional|paid)/.test(h)) return 'addon'; if (/^(none|no)$/.test(h) || h === 'false') return 'none'; return 'unknown' }
export const hmuaLabel = (e: Entry) => { const h = hmuaOf(e); if (h === 'included') return 'HMUA included'; if (h === 'addon') return 'HMUA add-on' + (e.hmua_price !== undefined && e.hmua_price !== null && e.hmua_price !== '' ? ' ' + (typeof e.hmua_price === 'number' ? fmt(e.hmua_price) : String(e.hmua_price)) : ''); if (h === 'none') return 'No HMUA'; return '' }
export const hmuaTone = (e: Entry) => hmuaOf(e) === 'included' ? 'bg-hmua-tint text-hmua-ink' : hmuaOf(e) === 'addon' ? 'bg-warn-tint text-warn-ink' : 'bg-surface-2 text-muted'
export const kmLabel = (e: Entry) => e.km !== undefined && e.km !== null ? '≈ ' + e.km + ' km' : '— km'
export const initials = (n: string) => short(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
const PLATE_HUES = ['--accent', '--accent-2', '--st-booked', '--st-quoted', '--st-replied', '--st-messaged']
export const plateHue = (e: Entry, i: number) => 'var(' + PLATE_HUES[(i + e.area.length + e.id.length) % PLATE_HUES.length] + ')'
export const ARTIST_IDS = new Set(DATA.filter(e => (e.kind === 'Photographer' && (e.tier === 'Artist' || e.tier === 'Premium')) || (e.tier === 'Artist' && e.kind !== 'Photographer')).map(e => e.id))
export const isArtist = (e: Entry) => ARTIST_IDS.has(e.id)
export const TYPES: { id: string; label: string; test: (e: Entry) => boolean }[] = [
  { id: 'studio', label: 'Studio', test: e => e.kind === 'All-in' || e.kind === 'Rental' },
  { id: 'allin', label: 'All-in', test: e => e.kind === 'All-in' },
  { id: 'rental', label: 'Rental only', test: e => e.kind === 'Rental' },
  { id: 'photographer', label: 'Photographer', test: e => e.kind === 'Photographer' },
  { id: 'gallery', label: 'Gallery', test: e => e.kind === 'Gallery' },
]
export type Preset = { id: string; label: string; icon: string; test: (e: Entry) => boolean }
export const PRESETS: Preset[] = [
  { id: 'artist', label: 'Artist-led', icon: '', test: isArtist },
  { id: 'bgc', label: 'Near BGC', icon: '', test: e => e.area === 'BGC' || (e.km !== undefined && e.km <= 6) },
  { id: 'bespoke', label: 'All-in bespoke', icon: '', test: isBespoke },
  { id: 'hmua', label: 'HMUA included', icon: '', test: e => hmuaOf(e) === 'included' },
  { id: 'late', label: 'Open late', icon: '', test: e => e.window === 'full' },
  { id: 'wa', label: 'Has WhatsApp', icon: '', test: e => !!e.mobile },
]
export type BudgetId = 'any' | '10k' | '20k' | '30k' | '50k'
export const BUDGET_STEPS: { id: BudgetId; label: string; max: number }[] = [
  { id: 'any', label: 'Any', max: Infinity },
  { id: '10k', label: '≤₱10k', max: 10000 },
  { id: '20k', label: '≤₱20k', max: 20000 },
  { id: '30k', label: '≤₱30k', max: 30000 },
  { id: '50k', label: '≤₱50k', max: 50000 },
]
// Studios without a published price always stay (shown as "Rate on request") — they're never hidden by budget.
export const inBudget = (e: Entry, budget: BudgetId) => { if (budget === 'any') return true; if (e.pnum === undefined) return true; return e.pnum <= BUDGET_STEPS.find(b => b.id === budget)!.max }
export const KEY = 'studio-finder-dec17-status'
export const PENDING_KEY = 'studio-finder-dec17-pending'
export const digits = (s: string) => s.replace(/[^0-9]/g, '')
export const enc = encodeURIComponent
export const fmt = (n: number) => '₱' + n.toLocaleString('en-PH')
export const short = (n: string) => n.split(' (')[0]
export const waHref = (e: Entry) => (e.mobile ? 'https://wa.me/' + digits(e.mobile) + '?text=' + enc(e.msg) : '')
export const priceShort = (e: Entry) => (e.pnum !== undefined ? 'from ' + fmt(e.pnum) : e.kind === 'Gallery' ? 'Referrals' : 'Rate on request')
export const priceParts = (e: Entry): { big: string; label: string } =>
  e.pnum !== undefined ? { big: fmt(e.pnum), label: 'From' } : e.kind === 'Gallery' ? { big: 'Referrals', label: '' } : { big: 'On request', label: 'Rate on request' }
export const spring = { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.8 }
export const EASE_LUX: [number, number, number, number] = [0.32, 0.72, 0, 1]
export const tap = () => { try { navigator.vibrate?.(8) } catch { /* unsupported */ } }
export const THEME_KEY = 'sf-theme'
export type Theme = 'dark' | 'light'
export function useTheme(): [Theme, () => void] {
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
export async function copyText(t: string): Promise<boolean> {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true } } catch { /* fallback */ }
  return copySync(t)
}
export { copySync }
export type Chan = 'wa' | 'waapp' | 'gmail' | 'mailapp' | 'sms' | 'viber' | 'viberchat' | 'email' | 'ig' | 'fb' | 'web' | 'call'
export interface Act { ch: Chan; label: string; hint: string; icon: string; href: string; prefill: boolean; external: boolean }
export const SUBJECT = 'Studio inquiry – Thu 17 Dec shoot'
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
export const useDesktop = (): boolean => {
  const [d, setD] = useState(detectDesktop)
  useEffect(() => {
    const f = () => setD(detectDesktop())
    window.addEventListener('resize', f)
    const mq = window.matchMedia('(pointer: fine)'); mq.addEventListener?.('change', f)
    return () => { window.removeEventListener('resize', f); mq.removeEventListener?.('change', f) }
  }, [])
  return d
}
export let DESKTOP = false
export function setDesktopFlag(v: boolean) { DESKTOP = v }
export function actions(e: Entry): Act[] {
  const a: Act[] = []
  const m = e.mobile
  const D = DESKTOP
  const isMac = typeof navigator !== 'undefined' && /Macintosh|Mac OS X/.test(navigator.userAgent)
  if (D) {
    if (m) a.push({ ch: 'wa', label: 'WhatsApp Web', hint: 'Opens WhatsApp Web in a new tab, message typed', icon: '', href: 'https://web.whatsapp.com/send?phone=' + digits(m) + '&text=' + enc(e.msg), prefill: true, external: true })
    if (m) a.push({ ch: 'waapp', label: 'WhatsApp app', hint: 'Opens the WhatsApp desktop app, message typed', icon: '', href: 'whatsapp://send?phone=' + digits(m) + '&text=' + enc(e.msg), prefill: true, external: false })
    if (e.email) a.push({ ch: 'gmail', label: 'Gmail', hint: 'Opens Gmail compose in a new tab, subject + message filled', icon: '', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(e.email) + '&su=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: true })
    if (e.email) a.push({ ch: 'mailapp', label: 'Mail app', hint: 'Opens your default mail app, filled in', icon: '', href: 'mailto:' + e.email + '?subject=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: false })
    if (m && isMac) a.push({ ch: 'sms', label: 'iMessage / SMS', hint: 'Opens Messages on this Mac, message typed', icon: '', href: 'sms:' + m + '?&body=' + enc(e.msg), prefill: true, external: false })
    if (e.ig) a.push({ ch: 'ig', label: 'Instagram DM', hint: 'Message copied; opens the DM in a new tab, paste it', icon: '', href: 'https://ig.me/m/' + e.ig, prefill: false, external: true })
    const fbD = fbId(e.fb)
    if (fbD) a.push({ ch: 'fb', label: 'Messenger', hint: 'Message copied; paste it in Messenger', icon: '', href: 'https://m.me/' + fbD, prefill: false, external: true })
    if (e.web) a.push({ ch: 'web', label: isArtist(e) ? 'Site / agency' : 'Website / booking', hint: 'Message copied; opens in a new tab', icon: '', href: e.web, prefill: false, external: true })
    a.push({ ch: 'viber', label: 'Viber desktop', hint: 'Needs the Viber desktop app; opens with text, pick the contact', icon: '', href: 'viber://forward?text=' + enc(e.msg), prefill: true, external: false })
    if (m) a.push({ ch: 'viberchat', label: 'Viber desktop: open chat', hint: 'Needs the Viber desktop app; paste the copied message', icon: '', href: 'viber://chat?number=%2B' + digits(m), prefill: false, external: false })
    const telD = m || e.phone
    if (telD && isMac) a.push({ ch: 'call', label: 'Call (Mac)', hint: 'Calls via iPhone/FaceTime if linked; message copied', icon: '', href: 'tel:' + telD, prefill: false, external: false })
    return a
  }
  a.length = 0
  if (m) a.push({ ch: 'wa', label: 'WhatsApp', hint: 'Opens chat with message ready', icon: '', href: 'https://wa.me/' + digits(m) + '?text=' + enc(e.msg), prefill: true, external: true })
  if (m) a.push({ ch: 'sms', label: 'SMS / iMessage', hint: 'Opens text with message ready', icon: '', href: 'sms:' + m + '?&body=' + enc(e.msg), prefill: true, external: false })
  if (e.email) a.push({ ch: 'email', label: 'Email', hint: 'Opens email with subject + message', icon: '', href: 'mailto:' + e.email + '?subject=' + enc(SUBJECT) + '&body=' + enc(e.msg), prefill: true, external: false })
  a.push({ ch: 'viber', label: 'Viber: message ready', hint: 'Viber opens with the text; pick the contact', icon: '', href: 'viber://forward?text=' + enc(e.msg), prefill: true, external: false })
  if (m) a.push({ ch: 'viberchat', label: 'Viber: open chat', hint: 'Opens chat, paste the copied message', icon: '', href: 'viber://chat?number=%2B' + digits(m), prefill: false, external: false })
  if (e.ig) a.push({ ch: 'ig', label: 'Instagram DM', hint: 'Message copied, paste it in the DM', icon: '', href: 'https://ig.me/m/' + e.ig, prefill: false, external: true })
  const fb = fbId(e.fb)
  if (fb) a.push({ ch: 'fb', label: 'Messenger', hint: 'Message copied, paste it in Messenger', icon: '', href: 'https://m.me/' + fb, prefill: false, external: true })
  if (e.web) a.push({ ch: 'web', label: isArtist(e) ? 'Site / agency' : 'Website / booking', hint: 'Message copied, paste it in their form/chat', icon: '', href: e.web, prefill: false, external: true })
  const tel = m || e.phone
  if (tel) a.push({ ch: 'call', label: 'Call', hint: 'Message copied for follow-up text', icon: '', href: 'tel:' + tel, prefill: false, external: false })
  if (e.phone && m && e.phone !== m) a.push({ ch: 'call', label: 'Call 1st number', hint: 'Message copied for follow-up text', icon: '', href: 'tel:' + e.phone, prefill: false, external: false })
  return a
}
export const bestAct = (e: Entry): Act => { const a = actions(e); if (DESKTOP) { return a.find(x => x.ch === 'wa') || a.find(x => x.ch === 'gmail') || a.find(x => x.ch === 'ig') || a.find(x => x.ch === 'fb') || a.find(x => x.ch === 'web') || a[0] } return a.find(x => x.ch === 'wa') || a.find(x => x.ch === 'sms') || a.find(x => x.ch === 'email') || a.find(x => x.ch === 'ig') || a.find(x => x.ch === 'fb') || a.find(x => x.ch === 'web') || a.find(x => x.ch === 'viber')! }
export type Send = (e: Entry, a: Act) => void
export function goAct(e: Entry, a: Act, flash: (m: string) => void) {
  const ok = copySync(e.msg)
  flash(a.prefill ? (ok ? 'Opened with message ready · also copied' : 'Opened with message ready') : (ok ? 'Message copied — paste & send' : 'Could not copy: long-press the message to copy'))
  if (a.external) { const w = window.open(a.href, '_blank'); if (w) { try { w.opener = null } catch { /* ignore */ } } else window.open(a.href, '_blank', 'noopener') }
  else if (DESKTOP) { const l = document.createElement('a'); l.href = a.href; l.style.display = 'none'; document.body.appendChild(l); l.click(); window.setTimeout(() => l.remove(), 500) }
  else window.location.href = a.href
}
export const actTone = (a: Act) => a.ch === 'wa' ? 'bg-wa text-white' : a.ch === 'ig' ? 'bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white' : a.ch === 'viber' || a.ch === 'viberchat' ? 'bg-accent2 text-white' : a.prefill ? 'bg-clay text-white' : 'bg-surface text-ink border border-line'

export const statusTone: Record<Status, string> = {
  'To contact': 'bg-surface/90 text-muted', Messaged: 'bg-info-tint text-info-ink', Replied: 'bg-warn-tint text-warn-ink', Quoted: 'bg-accent2-tint text-accent2-ink', Booked: 'bg-ok-tint text-ok-ink', 'Not a fit': 'bg-err-tint text-err-ink',
}
export const statusDot: Record<Status, string> = { 'To contact': 'bg-muted', Messaged: 'bg-info', Replied: 'bg-warn', Quoted: 'bg-accent2', Booked: 'bg-ok', 'Not a fit': 'bg-err' }
export const statusChipOn: Record<Status, string> = { 'To contact': 'bg-neutral text-white border-neutral', Messaged: 'bg-info text-white border-info', Replied: 'bg-warn text-white border-warn', Quoted: 'bg-accent2 text-white border-accent2', Booked: 'bg-ok text-white border-ok', 'Not a fit': 'bg-err text-white border-err' }
export const statusBar: Record<Status, string> = { 'To contact': 'bg-muted', Messaged: 'bg-info', Replied: 'bg-warn', Quoted: 'bg-accent2', Booked: 'bg-ok', 'Not a fit': 'bg-err' }
export const statusShort: Record<Status, string> = { 'To contact': 'To contact', Messaged: 'Messaged', Replied: 'Replied', Quoted: 'Quoted', Booked: 'Booked', 'Not a fit': 'Not a fit' }
export const NOTE_KEY = 'studio-finder-dec17-notes'
export const VIEW_KEY = 'studio-finder-dec17-view'
export const ts = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(+d)) return ''; const same = d.toDateString() === new Date().toDateString(); return (same ? '' : d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' }) + ', ') + d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }) }
export type View = 'cards' | 'list' | 'board'
export type NoteState = 'saving' | 'saved' | 'error' | undefined
export type Pipe = { set: (id: string, v: Status) => void; note: (id: string) => string; setNote: (id: string, v: string) => void; at: (id: string) => string; justSaved: (id: string) => boolean; noteState: (id: string) => NoteState; retryNote: (id: string) => void }
export { STATUSES }
export type { Entry, Status }
