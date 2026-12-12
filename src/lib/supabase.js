import { createClient } from '@supabase/supabase-js'

// Remove spaces and quotes that often sneak into .env values
const clean = (v) => (v || '').trim().replace(/^["']|["']$/g, '')
const url = clean(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '')
const key = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)

const placeholder = /YOUR-PROJECT|YOUR-ANON/i.test(url + key)
export const configured = Boolean(url && key) && !placeholder && /^https:\/\/.+\..+/.test(url)
export const supabaseUrl = url
export const supabase = configured ? createClient(url, key) : null

// Checks that the URL and key really reach a Supabase project. Returns { ok, message }.
export async function checkConnection() {
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    if (res.status === 401 || res.status === 403) return { ok: false, message: 'Supabase rejected the anon key. Copy the "anon public" key again from Project Settings > API.' }
    if (!res.ok) return { ok: false, message: `Supabase answered with status ${res.status}. Check the project URL.` }
    const s = await res.json()
    return { ok: true, message: 'Connected to Supabase.', autoconfirm: Boolean(s.mailer_autoconfirm), emailEnabled: s.external?.email !== false }
  } catch {
    return { ok: false, message: 'Cannot reach Supabase. Check the project URL in .env, your internet connection, and that the project is not paused.' }
  }
}
