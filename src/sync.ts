import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Status } from './types'

export const TABLE = 'studio_finder_status'
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const sb: SupabaseClient | null = URL && KEY ? createClient(URL, KEY, { auth: { persistSession: false } }) : null

export interface Row { entry_id: string; status: string; note: string | null; updated_at: string }
// A pending change. Only the fields present are written, so a note edit never overwrites a status and vice versa.
export interface Patch { status?: Status; note?: string }
export async function fetchAll(): Promise<Row[]> {
  if (!sb) throw new Error('no supabase config')
  const { data, error } = await sb.from(TABLE).select('entry_id,status,note,updated_at')
  if (error) throw error
  return (data || []) as Row[]
}
export async function upsert(entry_id: string, status: Status): Promise<void> {
  if (!sb) throw new Error('no supabase config')
  const { error } = await sb.from(TABLE).upsert({ entry_id, status }, { onConflict: 'entry_id' })
  if (error) throw error
}
export async function upsertMany(rows: { entry_id: string; status: Status }[]): Promise<void> {
  if (!sb || !rows.length) return
  const { error } = await sb.from(TABLE).upsert(rows, { onConflict: 'entry_id' })
  if (error) throw error
}
export async function savePatch(entry_id: string, p: Patch): Promise<void> {
  if (!sb) throw new Error('no supabase config')
  const upd: Record<string, string> = {}
  if (p.status !== undefined) upd.status = p.status
  if (p.note !== undefined) upd.note = p.note
  if (!Object.keys(upd).length) return
  const { data, error } = await sb.from(TABLE).update(upd).eq('entry_id', entry_id).select('entry_id')
  if (error) throw error
  if (data && data.length) return
  // No row yet: insert. If another device inserted meanwhile, fall back to update.
  const { error: e2 } = await sb.from(TABLE).insert({ entry_id, status: p.status ?? 'To contact', ...(p.note !== undefined ? { note: p.note } : {}) })
  if (e2) {
    const { error: e3 } = await sb.from(TABLE).update(upd).eq('entry_id', entry_id)
    if (e3) throw e3
  }
}
