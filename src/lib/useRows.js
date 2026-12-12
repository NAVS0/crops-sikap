import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// Loads rows from a table and reloads them whenever the table changes (Supabase Realtime).
// `build` receives the table query and returns it with filters/ordering applied.
export function useRows(table, build, deps = []) {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await build(supabase.from(table).select('*'))
    if (error) setError(error.message)
    else { setRows(data || []); setError('') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    load()
    const ch = supabase
      .channel(`${table}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, load)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load, table])
  return { rows, error, reload: load }
}
