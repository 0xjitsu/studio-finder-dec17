export type PaletteId = 'tyrian' | 'olive' | 'slate'

export interface Palette {
  id: PaletteId
  name: string
  swatch: string
  accent: string
}

// Sanzo Wada combinations — Tyrian 279, Olive 321, Slate 243
export const PALETTES: Palette[] = [
  { id: 'tyrian', name: 'Tyrian · 279', swatch: '#12354e', accent: '#eea78c' },
  { id: 'olive', name: 'Olive · 321', swatch: '#253122', accent: '#97acc8' },
  { id: 'slate', name: 'Slate · 243', swatch: '#34454c', accent: '#ebd3a2' },
]

const KEY = 'sf-palette'
const DEFAULT_PALETTE: PaletteId = 'tyrian'

export function getPalette(): PaletteId {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'tyrian' || v === 'olive' || v === 'slate') return v
  } catch {
    /* ignore */
  }
  return DEFAULT_PALETTE
}

export function setPalette(id: PaletteId) {
  document.documentElement.setAttribute('data-palette', id)
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* ignore */
  }
}
