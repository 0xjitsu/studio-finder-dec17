import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Status } from './types'

export const TABLE = 'studio_finder_status'
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const sb: SupabaseClient | null = URL && KEY ? createClient(URL, KEY, { auth: { persistSession: false } }) : null

export interface Row { entry_id: string; status: Status; updated_at: string }
export async function fetchAll(): Promise<Row[]> {
  if (!sb) throw new Error('no supabase config')
  const { data, error } = await sb.from(TABLE).select('entry_id,status,updated_at')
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
