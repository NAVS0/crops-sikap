import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { CROPS } from '../lib/constants.js'

// AEW review of the knowledge base (process 3.4 Approve Knowledge Entry):
// edit the prevention steps, then mark the entry as verified.
function Entry({ k }) {
  const [text, setText] = useState((k.prevention || []).join('\n'))
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(verified) {
    const prevention = text.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12)
    if (!prevention.length) { setMsg('Add at least one prevention step.'); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.from('knowledge').update({
      prevention, verified, source: verified ? 'Reviewed by an AEW' : 'Prototype sample entry, to be verified by an AEW',
    }).eq('id', k.id)
    setMsg(error ? 'Could not save: ' + error.message : verified ? 'Saved and marked verified.' : 'Saved as unverified.')
    setBusy(false)
  }

  return (
    <div className="card">
      <b>{k.disease}</b>{' '}
      <span className={'pill ' + (k.verified ? 'conf' : 'pend')}>{k.verified ? 'Verified' : 'Unverified sample'}</span>
      <label htmlFor={'p-' + k.id}>Prevention steps (one per line)</label>
      <textarea id={'p-' + k.id} style={{ minHeight: 110 }} value={text} onChange={(e) => setText(e.target.value)} />
      {msg && <div className={msg.startsWith('Could') || msg.startsWith('Add') ? 'err' : 'ok'}>{msg}</div>}
      <button className="btn" disabled={busy} onClick={() => save(true)}>Save and mark verified</button>{' '}
      <button className="btn sec" style={{ display: 'inline-block', width: 'auto' }} disabled={busy} onClick={() => save(false)}>Save as unverified</button>
    </div>
  )
}

export default function Knowledge({ knowledge }) {
  const verified = knowledge.filter((k) => k.verified).length
  return (
    <>
      <div className="card">
        <h2>Knowledge base review</h2>
        <p className="mu">Only an AEW should mark an entry verified. {verified} of {knowledge.length} entries are verified. Do not add chemical names or doses.</p>
      </div>
      {CROPS.map((crop) => {
        const rows = knowledge.filter((k) => k.crop === crop)
        return rows.length ? <section key={crop}><h2 style={{ margin: '12px 0 6px' }}>{crop}</h2>{rows.map((k) => <Entry key={k.id + (k.verified ? 'v' : 'u')} k={k} />)}</section> : null
      })}
    </>
  )
}
