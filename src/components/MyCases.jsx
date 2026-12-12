import CaseCard from './CaseCard.jsx'

export default function MyCases({ cases, uid, dis, labelName }) {
  const mine = cases.filter((c) => c.owner_id === uid)
  return (
    <>
      <div className="card">
        <h2>My cases</h2>
        <p className="mu">Cases you saved. They stay here when you come back later.</p>
      </div>
      {mine.length
        ? mine.map((c) => <CaseCard key={c.id} c={c} dis={dis} labelName={labelName} />)
        : <p className="mu">No cases yet. Use New case to add one.</p>}
    </>
  )
}
