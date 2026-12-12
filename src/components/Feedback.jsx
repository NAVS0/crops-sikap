import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { SUS_Q } from '../lib/constants.js'

export default function Feedback({ uid }) {
  const [ans, setAns] = useState(Array(10).fill(''))
  const [task, setTask] = useState('')
  const [comment, setComment] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function send() {
    if (ans.some((a) => !a) || !task) { setMsg('Answer every question.'); return }
    setBusy(true)
    const { error } = await supabase.from('sus').insert({
      owner_id: uid, answers: ans.map(Number), task, comment: comment.trim().slice(0, 300),
    })
    if (error) { setMsg('Could not save: ' + error.message); setBusy(false) } else setDone(true)
  }

  if (done) return <div className="card"><h2 className="ok">Thank you</h2><p>Your answers were saved.</p></div>
  return (
    <div className="card">
      <h2>Feedback after you try the app</h2>
      <p className="mu">Rate each statement from 1 (strongly disagree) to 5 (strongly agree).</p>
      <label>Could you save a case with a photo?</label>
      <select value={task} onChange={(e) => setTask(e.target.value)}>
        <option value="">Choose</option>
        <option value="yes">Yes, on my own</option>
        <option value="help">Yes, with help</option>
        <option value="no">No</option>
      </select>
      {SUS_Q.map((q, i) => (
        <div className="q" key={i}>
          <span>{i + 1}. {q}</span>
          <select aria-label={'Answer ' + (i + 1)} value={ans[i]} onChange={(e) => setAns(ans.map((a, j) => (j === i ? e.target.value : a)))}>
            <option value="">–</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
          </select>
        </div>
      ))}
      <label>Comments</label>
      <textarea maxLength={300} placeholder="Anything confusing or missing?" value={comment} onChange={(e) => setComment(e.target.value)} />
      {msg && <div className="err">{msg}</div>}
      <button className="btn" disabled={busy} onClick={send}>Send feedback</button>
    </div>
  )
}
