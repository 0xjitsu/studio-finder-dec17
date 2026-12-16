import { useState } from 'react'
import { PALETTES, getPalette, setPalette, type PaletteId } from '../theme'

export default function PaletteSwitcher() {
  const [active, setActive] = useState<PaletteId>(getPalette())

  const choose = (id: PaletteId) => {
    setPalette(id)
    setActive(id)
  }

  return (
    <div data-testid="palette-switcher" className="inline-flex items-center gap-1.5">
      {PALETTES.map(p => {
        const on = p.id === active
        return (
          <button
            key={p.id}
            type="button"
            data-palette={p.id}
            aria-pressed={on}
            aria-label={p.name + ' palette'}
            onClick={() => choose(p.id)}
            className="h-[18px] w-[18px] shrink-0 rounded-full border border-line transition-shadow"
            style={{
              background: `linear-gradient(135deg, ${p.swatch} 50%, ${p.accent} 50%)`,
              boxShadow: on ? '0 0 0 1px var(--surface), 0 0 0 2px var(--text)' : 'none',
            }}
          />
        )
      })}
    </div>
  )
}
