import { fmt } from '../lib/stats.js'

// Function 3: anonymised incidence summary of confirmed cases (no names, photos or notes)
export default function Incidence({ cases, labelName }) {
  const done = cases.filter((c) => c.status === 'confirmed' && c.aew_label !== 'other')
  const byDisease = {}
  const byBarangay = {}
  for (const c of done) {
    byDisease[c.aew_label] = (byDisease[c.aew_label] || 0) + 1
    byBarangay[c.barangay] = (byBarangay[c.barangay] || 0) + 1
  }
  const rows = Object.entries(byDisease).sort((a, b) => b[1] - a[1])
  const mx = rows.length ? rows[0][1] : 1
  function exportCsv() {
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const lines = [['date', 'crop', 'plant_part', 'barangay', 'diagnosis'].join(',')]
    for (const c of done) lines.push([fmt(c.created_at), c.crop, c.part, c.barangay, labelName(c.aew_label)].map(esc).join(','))
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'tigaon-incidence.csv'; a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <>
      <div className="card">
        <h2>Disease incidence summary</h2>
        <p className="mu">Confirmed cases only. No names, photos or notes. {done.length} confirmed case{done.length === 1 ? '' : 's'}.</p>
        {rows.length ? rows.map(([k, n]) => (
          <div className="bl" key={k}>
            <span>{labelName(k)}</span>
            <div><div className="bar" style={{ width: Math.round((100 * n) / mx) + '%' }} /></div>
            <b>{n}</b>
          </div>
        )) : <p className="mu">No confirmed cases yet.</p>}
        <button className="btn sec" style={{ display: 'inline-block', width: 'auto' }} disabled={!done.length} onClick={exportCsv}>Download CSV (no names, photos or notes)</button>
      </div>
      <div className="card">
        <b>By barangay</b>
        <table>
          <thead><tr><th>Barangay</th><th>Cases</th></tr></thead>
          <tbody>
            {Object.entries(byBarangay).sort((a, b) => b[1] - a[1]).map(([k, n]) => <tr key={k}><td>{k}</td><td>{n}</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  )
}
