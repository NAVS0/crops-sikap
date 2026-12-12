import { fmt } from '../lib/stats.js'
import Photo from './Photo.jsx'

export default function CaseCard({ c, dis, labelName }) {
  const k = c.aew_label ? dis(c.aew_label) : null
  return (
    <div className="card">
      <div className="row">
        <Photo path={c.photo_path} alt="Case photo" />
        <div>
          <b>{c.crop} · {c.part}</b>
          <div className="mu">{c.barangay} · {fmt(c.created_at)} · ref {c.id.slice(0, 6).toUpperCase()}</div>
          <div>
            <span className={'pill ' + (c.status === 'confirmed' ? 'conf' : 'pend')}>
              {c.status === 'confirmed' ? 'Confirmed by AEW' : 'Pending review'}
            </span>
          </div>
          {c.note && <div className="mu">Your note: {c.note}</div>}
        </div>
      </div>
      {c.status === 'confirmed' && (
        <div>
          <p><b>Diagnosis: </b>{labelName(c.aew_label)}</p>
          {c.aew_note && <p><b>AEW note: </b>{c.aew_note}</p>}
          {k?.prevention ? (
            <div>
              <b>Prevention tips</b>
              <ul>{k.prevention.map((p, i) => <li key={i}>{p}</li>)}</ul>
              <p className="mu">{k.verified ? 'Reviewed by an AEW. ' : 'Unverified sample guidance for this prototype. '}Ask your AEW before using any chemicals.</p>
            </div>
          ) : c.aew_label === 'healthy' ? (
            <p className="mu">Keep watching the plant and keep the field clean.</p>
          ) : (
            <p className="mu">Ask your AEW for advice on this case.</p>
          )}
        </div>
      )}
    </div>
  )
}
