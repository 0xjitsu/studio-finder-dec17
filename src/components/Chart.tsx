import { useState } from 'react'
import { DATA, short, type Entry } from '../lib'

export function Chart({ onPick }: { onPick: (e: Entry) => void }) {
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
          <rect x={L} y={Y(10000)} width={X(7) - L} height={H - B - Y(10000)} fill="var(--color-ok-tint)" opacity=".6" rx="8" />
          {[0, 5000, 10000, 15000, 20000].map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v ? '₱' + v / 1000 + 'k' : '0'}</text></g>)}
          {[4, 5, 6, 7, 8, 9, 10].map(v => <text key={v} x={X(v)} y={H - B + 18} textAnchor="middle" fontSize="11" fill="var(--muted)">{v}</text>)}
          <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--muted)">km from St. Luke's BGC (est.)</text>
          {placed.map(({ e, cx, cy }) => (
            <g key={e.id} onClick={() => setHot(e)} className="cursor-pointer" role="button" tabIndex={0} aria-label={short(e.name)} onKeyDown={k => { if (k.key === 'Enter') setHot(e) }}>
              <circle cx={cx} cy={cy} r={18} fill="transparent" />
              <circle cx={cx} cy={cy} r={hot?.id === e.id ? 10 : 7} fill={e.kind === 'All-in' ? 'var(--color-clay)' : 'var(--color-ink)'} fillOpacity=".88" stroke="var(--color-surface)" strokeWidth="2.5" style={{ transition: 'r .2s' }} />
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
