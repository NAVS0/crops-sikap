import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { fmt } from '../lib/stats.js'
import Photo from './Photo.jsx'

// AEW step: confirm the diagnosis label for a pending case
export default function Queue({ uid, cases, knowledge }) {
  const pend = useMemo(
    () => cases.filter((c) => c.status === 'pending').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    [cases]
  )
  const [sel, setSel] = useState(null)
  const [label, setLabel] = useState('')
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const c = pend.find((x) => x.id === sel)
  useEffect(() => { setLabel(''); setNote(''); setMsg('') }, [sel])
  const opts = c ? knowledge.filter((k) => k.crop === c.crop) : []

  async function confirm() {
    if (!label) { setMsg('Choose a label.'); return }
    setBusy(true)
    const { error } = await supabase.from('cases').update({
      status: 'confirmed', aew_label: label, aew_note: note.trim().slice(0, 200),
      confirmed_at: new Date().toISOString(), confirmed_by: uid,
    }).eq('id', c.id)
    if (error) setMsg('Could not save: ' + error.message)
    else setSel(null)
    setBusy(false)
  }

  return (
    <>
      <div className="card">
        <h2>Review queue</h2>
        <p className="mu">Cases waiting for an AEW label. Only AEW accounts see this tab.</p>
      </div>
      {!pend.length ? <p className="mu">Nothing to review.</p> : (
        <div className="card">
          {pend.map((x) => (
            <button key={x.id} className={'btn sec' + (sel === x.id ? ' on' : '')} onClick={() => setSel(x.id)}>
              {x.crop} · {x.part} · {x.barangay} · {fmt(x.created_at)}
            </button>
          ))}
        </div>
      )}
      {c && (
        <div className="card">
          <b>{c.crop} · {c.part}</b>
          <div className="mu">{c.barangay}</div>
          <Photo className="big" path={c.photo_path} alt="Case photo" />
          {c.note && <p>Farmer note: {c.note}</p>}
          <label>Diagnosis label</label>
          <select value={label} onChange={(e) => setLabel(e.target.value)}>
            <option value="">Choose a label</option>
            {opts.map((k) => <option key={k.id} value={k.id}>{k.disease}</option>)}
            <option value="healthy">No disease found</option>
            <option value="other">Other or not sure</option>
          </select>
          <label>Note</label>
          <textarea maxLength={200} placeholder="Note for the farmer (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          {msg && <div className="err">{msg}</div>}
          <button className="btn" disabled={busy} onClick={confirm}>Confirm diagnosis</button>
        </div>
      )}
    </>
  )
}
