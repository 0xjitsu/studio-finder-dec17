export interface Entry { id: string; name: string; area: string; tier: string; kind: string; price: string; pnum?: number; km?: number; what: string; hours: string; flag?: string; phone?: string; mobile?: string; ig?: string; fb?: string; web?: string; email?: string; msg: string; src: string; order: number; imgs: string[]; window: 'full'|'partial'|'unknown'; windowNote: string }
export const STATUSES = ['To contact','Contacted','Replied','Booked','No'] as const
export type Status = typeof STATUSES[number]
