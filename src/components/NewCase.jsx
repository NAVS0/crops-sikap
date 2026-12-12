import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { BUCKET, CROPS, PARTS } from '../lib/constants.js'
import { checkQuality, loadImg, shrink } from '../lib/image.js'
import Photo from './Photo.jsx'

const EMPTY = { crop: '', part: '', barangay: '', note: '' }

// Starred requirement FR-1: input -> validation -> processing (queued for AEW) -> storage -> output
export default function NewCase({ uid, goMine }) {
  const [f, setF] = useState(EMPTY)
  const [file, setFile] = useState(null)
  const [prev, setPrev] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const pick = (e) => {
    const x = e.target.files[0] || null
    setFile(x)
    setPrev(x ? URL.createObjectURL(x) : '')
  }

  async function save() {
    setMsg('')
    setBusy(true)
    const t0 = performance.now()
    let reason = ''
    try {
      // --- validation ---
      const errs = []
      if (!f.crop) errs.push('Choose a crop.')
      if (!f.part) errs.push('Choose the plant part.')
      if (!f.barangay.trim()) errs.push('Enter your barangay.')
      if (!file) errs.push('Add a photo.')
      if (errs.length) { reason = 'form'; throw new Error(errs.join(' ')) }
      if (!['image/jpeg', 'image/png'].includes(file.type)) { reason = 'type'; throw new Error('The photo must be a JPEG or PNG file.') }
      if (file.size > 10 * 1024 * 1024) { reason = 'size'; throw new Error('The photo is larger than 10 MB. Use a smaller photo.') }
      const img = await loadImg(file)
      if (img.width < 224 || img.height < 224) { reason = 'small'; throw new Error('The photo is too small. It must be at least 224 by 224 pixels.') }
      const q = checkQuality(img)
      if (q) { reason = 'quality'; throw new Error(q) }
      const validateMs = performance.now() - t0

      // --- storage: photo, then case record ---
      const blob = await shrink(img)
      const id = crypto.randomUUID()
      const path = `${uid}/${id}.jpg`
      const t1 = performance.now()
      const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
      if (up.error) throw new Error('Photo upload failed: ' + up.error.message)
      const uploadMs = performance.now() - t1

      const t2 = performance.now()
      const rec = {
        id, owner_id: uid, crop: f.crop, part: f.part,
        barangay: f.barangay.trim().slice(0, 40), note: f.note.trim().slice(0, 200),
        photo_path: path, status: 'pending',
      }
      const ins = await supabase.from('cases').insert(rec)
      if (ins.error) throw new Error('Could not save the case: ' + ins.error.message)
      const saveMs = performance.now() - t2
      const total = performance.now() - t0

      // --- measured non-functional requirement ---
      await supabase.from('metrics').insert({
        owner_id: uid, validate_ms: Math.round(validateMs), upload_ms: Math.round(uploadMs),
        save_ms: Math.round(saveMs), total_ms: Math.round(total), bytes: blob.size, ok: true,
      })
      setSaved({ ...rec, ms: total })
    } catch (e) {
      setMsg(e.message)
      if (reason && reason !== 'form') {
        await supabase.from('metrics').insert({ owner_id: uid, ok: false, reason, total_ms: Math.round(performance.now() - t0) })
      }
    }
    setBusy(false)
  }

  if (saved) {
    return (
      <div className="card">
        <h2 className="ok">Case saved</h2>
        <p>Reference: <b>{saved.id.slice(0, 6).toUpperCase()}</b></p>
        <p>{saved.crop}, {saved.part}, {saved.barangay}</p>
        <Photo className="big" path={saved.photo_path} alt="Photo you submitted" />
        <p><span className="pill pend">Pending review</span> An Agricultural Extension Worker (AEW) will confirm the diagnosis. Open My cases to see the result and prevention tips.</p>
        <p className="mu">Saved in {Math.round(saved.ms)} ms.</p>
        <button className="btn" onClick={() => { setSaved(null); setF(EMPTY); setFile(null); setPrev('') }}>Submit another case</button>{' '}
        <button className="btn sec" style={{ display: 'inline-block', width: 'auto' }} onClick={goMine}>Go to My cases</button>
      </div>
    )
  }

  return (
    <div className="card">
      <h2>New case</h2>
      <p className="mu">Step 1: choose the crop and where the problem started. Step 2: add a clear photo of the affected part. Step 3: save.</p>
      <label htmlFor="crop">Crop</label>
      <select id="crop" value={f.crop} onChange={set('crop')}>
        <option value="">Choose a crop</option>
        {CROPS.map((c) => <option key={c}>{c}</option>)}
      </select>
      <label htmlFor="part">Plant part where it started</label>
      <select id="part" value={f.part} onChange={set('part')}>
        <option value="">Where did the problem start?</option>
        {PARTS.map((c) => <option key={c}>{c}</option>)}
      </select>
      <label htmlFor="brgy">Barangay</label>
      <input id="brgy" maxLength={40} placeholder="Barangay" value={f.barangay} onChange={set('barangay')} />
      <label htmlFor="note">Notes</label>
      <textarea id="note" maxLength={200} placeholder="What did you notice? (optional)" value={f.note} onChange={set('note')} />
      <label htmlFor="file">Photo (JPEG or PNG, at least 224 by 224 pixels)</label>
      <input id="file" type="file" accept="image/jpeg,image/png" onChange={pick} />
      {prev && <img className="big" src={prev} alt="Photo preview" />}
      {msg && <div className="err" role="alert">{msg}</div>}
      <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save case'}</button>
    </div>
  )
}
