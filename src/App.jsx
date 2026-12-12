import { useEffect, useMemo, useState } from 'react'
import { configured, supabase } from './lib/supabase.js'
import { useRows } from './lib/useRows.js'
import Login from './components/Login.jsx'
import NewCase from './components/NewCase.jsx'
import MyCases from './components/MyCases.jsx'
import Feedback from './components/Feedback.jsx'
import Queue from './components/Queue.jsx'
import Incidence from './components/Incidence.jsx'
import Perf from './components/Perf.jsx'
import Results from './components/Results.jsx'
import Knowledge from './components/Knowledge.jsx'

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!configured) {
    return (
      <main>
        <div className="card">
          <h2>Setup needed</h2>
          <p>The Supabase URL or anon key is missing or still a placeholder. Copy <code>.env.example</code> to <code>.env</code> (the file must be named exactly <code>.env</code>, in the same folder as <code>package.json</code>), paste your real values, then <b>stop and restart</b> <code>npm run dev</code>. Vite reads .env only when it starts. See README.md.</p>
        </div>
      </main>
    )
  }
  if (session === undefined) return <main><p className="mu">Loading…</p></main>
  if (!session) return <Login />
  return <Shell session={session} />
}

function Shell({ session }) {
  const uid = session.user.id
  const [tab, setTab] = useState('new')

  const { rows: profiles } = useRows('profiles', (q) => q.eq('id', uid), [uid])
  const isAEW = profiles[0]?.role === 'aew'

  const { rows: knowledge } = useRows('knowledge', (q) => q, [])
  const { rows: cases, error: casesError } = useRows(
    'cases',
    (q) => (isAEW ? q : q.eq('owner_id', uid)).order('created_at', { ascending: false }),
    [isAEW, uid]
  )
  const { rows: metrics } = useRows('metrics', (q) => (isAEW ? q : q.eq('owner_id', uid)), [isAEW, uid])
  const { rows: sus } = useRows('sus', (q) => (isAEW ? q : q.eq('owner_id', uid)), [isAEW, uid])

  const dis = (id) => knowledge.find((k) => k.id === id)
  const labelName = (id) => {
    if (id === 'healthy') return 'No disease found'
    if (id === 'other') return 'Other or not sure'
    const k = dis(id)
    return k ? `${k.disease} (${k.crop})` : id || ''
  }
  const pending = useMemo(() => cases.filter((c) => c.status === 'pending').length, [cases])

  const tabs = [
    ['new', 'New case'], ['mine', 'My cases'], ['fb', 'Feedback'],
    ...(isAEW ? [['queue', `Review queue (${pending})`], ['inc', 'Incidence'], ['kb', 'Knowledge'], ['perf', 'Performance'], ['res', 'Test results']] : []),
  ]
  const common = { uid, knowledge, dis, labelName, cases }

  return (
    <>
      <header>
        <div className="brand">
          <div className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-5 6-8 10-10"/></svg>
          </div>
          <div>
            <h1>Crops-Sikap</h1>
            <p>Draft for review. Not yet reviewed or approved by the adviser or the academic panel. Tigaon, Camarines Sur.</p>
          </div>
        </div>
        <div className="who">
          <div>{session.user.email}</div>
          <span className="role">{isAEW ? 'AEW' : 'Grower'}</span>
          <div><button onClick={() => supabase.auth.signOut()}>Sign out</button></div>
        </div>
      </header>
      <nav role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>
      <main>
        {casesError && <p className="err">{casesError}</p>}
        {tab === 'new' && <NewCase {...common} goMine={() => setTab('mine')} />}
        {tab === 'mine' && <MyCases {...common} />}
        {tab === 'fb' && <Feedback uid={uid} />}
        {isAEW && tab === 'queue' && <Queue {...common} />}
        {isAEW && tab === 'inc' && <Incidence {...common} />}
        {isAEW && tab === 'kb' && <Knowledge knowledge={knowledge} />}
        {isAEW && tab === 'perf' && <Perf metrics={metrics} />}
        {isAEW && tab === 'res' && <Results sus={sus} />}
      </main>
    </>
  )
}
