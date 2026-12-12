import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { BUCKET } from '../lib/constants.js'

// The bucket is private, so each photo is shown through a short-lived signed link.
// If the link cannot be made, the reason is shown instead of an empty box.
export default function Photo({ path, className, alt }) {
  const [url, setUrl] = useState('')
  const [problem, setProblem] = useState('')
  useEffect(() => {
    let live = true
    setUrl(''); setProblem('')
    if (!path) { setProblem('No photo saved for this case.'); return }
    supabase.storage.from(BUCKET).createSignedUrl(path, 3600).then(({ data, error }) => {
      if (!live) return
      if (error || !data) setProblem('Photo unavailable: ' + (error?.message || 'unknown error'))
      else setUrl(data.signedUrl)
    })
    return () => { live = false }
  }, [path])
  if (problem) return <div className={(className || '') + ' ph mu'} style={{ padding: 8, fontSize: 12 }}>{problem}</div>
  if (!url) return <div className={(className || '') + ' ph'} aria-hidden="true" />
  return <img className={className} src={url} alt={alt} onError={() => setProblem('Photo could not be loaded.')} />
}
