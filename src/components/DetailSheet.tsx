import { useState, type CSSProperties } from 'react'
import { motion, useDragControls, type PanInfo } from 'motion/react'
import { useDesktop, setDesktopFlag, bestAct, actions, actTone, isArtist, isBespoke, hmuaLabel, kmLabel, initials, plateHue, short, spring, type Entry, type Status, type Pipe, type Send } from '../lib'
import { StatusChips, NoteBox, Tag, HmuaBadge } from './ui'

export function DetailSheet({ e, status, pipe, onClose, onCopy, onSend }: { e: Entry; status: Status; pipe: Pipe; onClose: () => void; onCopy: () => void; onSend: Send }) {
  const desktop = useDesktop(); setDesktopFlag(desktop)
  const best = bestAct(e)
  const controls = useDragControls()
  const tel = e.mobile || e.phone
  const [active, setActive] = useState(0)
  const main = e.imgs[active]
  const onEnd = (_: unknown, info: PanInfo) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose() }
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center" role="dialog" aria-modal="true" aria-label={e.name}>
      <motion.div className="absolute inset-0 bg-black/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div layout layoutId={'card-' + e.id} drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} onDragEnd={onEnd}
        initial={{ opacity: 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '100%' }} transition={spring}
        className="relative w-full md:max-w-2xl max-h-[93vh] md:max-h-[88vh] flex flex-col bg-bone rounded-t-[30px] md:rounded-[30px] border border-line overflow-hidden"
        style={{ boxShadow: 'var(--shadow-card-hover)' }}>
        <div onPointerDown={ev => controls.start(ev)} className="touch-none cursor-grab active:cursor-grabbing shrink-0 pt-2.5 pb-2 px-4 flex items-center justify-between">
          <span className="w-11" />
          <span className="w-10 h-1.5 rounded-full bg-muted" aria-hidden />
          <button onClick={onClose} aria-label="Close" className="w-11 h-11 rounded-full bg-surface border border-line text-xl grid place-items-center">×</button>
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1">
          <div className="relative mx-4 aspect-[4/3] rounded-3xl overflow-hidden corner-marks" style={{ '--plate-hue': plateHue(e, e.order) } as CSSProperties}>
            {main ? <img key={main} src={main} alt={e.name + ' photo'} className="w-full h-full object-cover" />
              : <div className="plate w-full h-full grid place-items-center"><div className="plate-grain" aria-hidden /><div className="relative font-serif text-[76px] leading-none text-[#f3ece1]/95">{initials(e.name)}</div></div>}
            <div className="absolute inset-x-0 bottom-0 pt-16 pb-4 px-4" style={{ background: 'linear-gradient(to top, color-mix(in oklab, var(--plate-hue) 35%, black 60%), transparent)' }}>
              <h2 className="font-serif text-[#f3ece1] leading-tight tracking-tight text-[28px]">{short(e.name)}</h2>
              <div className="mt-0.5 text-[11px] uppercase tracking-widest text-[#f3ece1]/85">{[e.area === 'Any' ? '' : e.area, kmLabel(e)].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          {e.imgs.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pt-2.5">
              {e.imgs.map((s, idx) => (
                <button key={s} onClick={() => setActive(idx)} className={'shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-colors ' + (idx === active ? 'border-clay' : 'border-transparent')}>
                  <img src={s} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="p-5 space-y-5">
            <div>
              <div className="flex flex-wrap gap-1.5"><Tag tone="bg-ink text-bone">#{e.order} priority</Tag>{isArtist(e) && <Tag tone="bg-blush text-clay">Artist-led</Tag>}{isBespoke(e) && <Tag tone="bg-accent2-tint text-accent2-ink">All-in bespoke</Tag>}<HmuaBadge e={e} /><Tag>{e.kind}</Tag><Tag>{e.tier}</Tag>
                {e.window === 'full' && <Tag tone="bg-ok-tint text-ok-ink">Open 1–10 PM</Tag>}{e.window === 'partial' && <Tag tone="bg-warn-tint text-warn-ink">{e.windowNote}</Tag>}</div>
              <div className="mt-3 font-serif text-[28px] leading-tight tracking-tight">{e.price}</div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                <div className="rounded-2xl bg-surface p-3"><dt className="text-muted">Distance</dt><dd className="font-medium">{e.km !== undefined ? '≈ ' + e.km + ' km from St. Luke\'s BGC (estimate)' : '— (distance not estimated)'}</dd></div>
                <div className="rounded-2xl bg-surface p-3"><dt className="text-muted">Hours</dt><dd className="font-medium">{e.hours}</dd></div>
              </dl>
            </div>
            {e.hmua_note && <div className="rounded-2xl bg-hmua-tint border border-line text-[14px] p-3.5 leading-relaxed" data-hmuanote-sheet={e.id}><div className="text-[11px] tracking-widest font-semibold text-hmua-ink mb-1">HAIR &amp; MAKEUP (HMUA){hmuaLabel(e) ? ' · ' + hmuaLabel(e).toUpperCase() : ' · NOT CONFIRMED'}</div><div className="text-ink/85">{e.hmua_note}</div>{e.hmua_src && <a href={e.hmua_src} target="_blank" rel="noopener noreferrer" className="text-[12px] text-clay underline break-all">Source</a>}</div>}
            {e.flag && <div className="rounded-2xl bg-warn-tint border border-line text-warn-ink text-[14px] p-3.5 leading-relaxed">{e.flag}</div>}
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
                <div className="text-[11px] tracking-widest font-semibold text-muted mb-1.5">NOTES · QUOTE, SLOT, DEPOSIT</div>
                <NoteBox id={e.id} pipe={pipe} rows={3} />
              </div>
            </div>
            <p className="text-[12px] text-muted break-words pb-2">Source: {e.src}</p>
          </div>
        </div>
        <div className="shrink-0 border-t border-line bg-bone/95 backdrop-blur px-3 pt-3 flex gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
          {tel && !(desktop && !/Macintosh|Mac OS X/.test(navigator.userAgent)) ? <motion.button whileTap={{ scale: 0.95 }} onClick={() => onSend(e, actions(e).find(a => a.ch === 'call')!)} className="h-12 px-4 rounded-2xl bg-surface border border-line font-semibold text-[15px]">Call</motion.button> : null}
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => onSend(e, best)} className={'h-12 flex-1 min-w-0 rounded-2xl font-semibold text-[15px] px-3 truncate ' + actTone(best)}>Send via {best.label}</motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={onCopy} className="h-12 px-4 rounded-2xl bg-ink text-bone font-semibold text-[15px]">Copy</motion.button>
        </div>
      </motion.div>
    </div>
  )
}
