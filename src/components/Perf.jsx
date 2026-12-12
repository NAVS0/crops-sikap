import { TARGET_MS } from '../lib/constants.js'
import { pct } from '../lib/stats.js'

// Measured non-functional requirement (NFR-1): submission time
export default function Perf({ metrics }) {
  const ok = metrics.filter((m) => m.ok)
  const t = ok.map((m) => m.total_ms)
  const under = t.filter((x) => x <= TARGET_MS).length
  const rejected = metrics.filter((m) => !m.ok).length
  const nd = 'no data'
  const rows = [
    ['Successful submissions', ok.length],
    ['Median total time', t.length ? pct(t, 50) + ' ms' : nd],
    ['95th percentile total time', t.length ? pct(t, 95) + ' ms' : nd],
    ['Submissions within target', t.length ? `${under} of ${t.length} (${Math.round((100 * under) / t.length)} percent)` : nd],
    ['Median upload time', ok.length ? pct(ok.map((m) => m.upload_ms), 50) + ' ms' : nd],
    ['Median save time', ok.length ? pct(ok.map((m) => m.save_ms), 50) + ' ms' : nd],
    ['Median photo size sent', ok.length ? Math.round(pct(ok.map((m) => m.bytes), 50) / 1024) + ' KB' : nd],
    ['Photos rejected by validation', rejected],
    ['Result', t.length ? (pct(t, 95) <= TARGET_MS ? 'Requirement met' : 'Requirement not met') : nd],
  ]
  return (
    <div className="card">
      <h2>Measured requirement: submission time</h2>
      <p className="mu">Requirement: 95 percent of case submissions (photo check, upload and save) finish within {TARGET_MS / 1000} seconds. Times are measured in the user's browser at each real submission.</p>
      <table><tbody>{rows.map(([l, v]) => <tr key={l}><td>{l}</td><td>{v}</td></tr>)}</tbody></table>
    </div>
  )
}
