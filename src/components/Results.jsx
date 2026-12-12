import { susScore } from '../lib/stats.js'

export default function Results({ sus }) {
  const scores = sus.map((s) => susScore(s.answers))
  const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null
  const c = { yes: 0, help: 0, no: 0 }
  sus.forEach((s) => { if (c[s.task] != null) c[s.task]++ })
  return (
    <div className="card">
      <h2>Usability test results</h2>
      <p className="mu">Computed from the feedback forms people submitted. Nothing here is typed in by hand.</p>
      <table>
        <tbody>
          <tr><td>Participants who answered</td><td>{sus.length}</td></tr>
          <tr><td>Mean SUS score (0 to 100)</td><td>{mean == null ? 'no data' : mean.toFixed(1)}</td></tr>
          <tr><td>Saved a case on their own</td><td>{c.yes}</td></tr>
          <tr><td>Saved a case with help</td><td>{c.help}</td></tr>
          <tr><td>Could not save a case</td><td>{c.no}</td></tr>
        </tbody>
      </table>
      <b>Individual scores</b>
      <ul>{sus.map((s, i) => <li key={s.id}>Participant {i + 1}: SUS {scores[i].toFixed(1)}{s.comment ? ' · ' + s.comment : ''}</li>)}</ul>
    </div>
  )
}
