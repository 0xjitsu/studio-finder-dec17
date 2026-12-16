export interface Entry { tags?: string[]; lat?: number; lng?: number; address?: string; subarea?: string; id: string; name: string; area: string; tier: string; kind: string; price: string; pnum?: number; km?: number; what: string; hours: string; flag?: string; phone?: string; mobile?: string; ig?: string; fb?: string; web?: string; email?: string; msg: string; src: string; order: number; imgs: string[]; window: 'full'|'partial'|'unknown'; windowNote: string }
// v6 pipeline. Legacy v5 values stay valid in the database and are mapped on read: 'Contacted' -> 'Messaged', 'No' -> 'Not a fit'.
export const STATUSES = ['To contact', 'Messaged', 'Replied', 'Quoted', 'Booked', 'Not a fit'] as const
export type Status = typeof STATUSES[number]
export const norm = (s: string | undefined | null): Status => s === 'Contacted' ? 'Messaged' : s === 'No' ? 'Not a fit' : (STATUSES as readonly string[]).includes(s || '') ? (s as Status) : 'To contact'
