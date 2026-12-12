import { useEffect, useState } from 'react'
import { checkConnection, supabase } from '../lib/supabase.js'

// Turns Supabase's short error texts into steps the user can act on
function explain(error) {
  const m = (error.message || '').toLowerCase()
  if (m.includes('email not confirmed')) return 'Your email is not confirmed yet. Open the confirmation email, or turn off "Confirm email" in Supabase (Authentication > Providers > Email), then use "Send confirmation email again" below.'
  if (m.includes('invalid login credentials')) return 'Wrong email or password, or this account does not exist yet. If you never created it, choose "Create an account" first.'
  if (m.includes('rate limit')) return 'Too many emails were sent from this Supabase project. Wait an hour, or turn off "Confirm email" in Supabase so no email is needed.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'This email already has an account. Choose "Sign in" instead.'
  if (m.includes('database error saving new user')) return 'The database setup is incomplete. Run all of supabase/schema.sql in the Supabase SQL Editor, then try again.'
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Sign-ups are turned off. In Supabase, open Authentication > Providers > Email and turn sign-ups on.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Cannot reach Supabase. Check the project URL in .env and your internet connection.'
  return error.message
}

export default function Login() {
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [conn, setConn] = useState(null)
  const [canResend, setCanResend] = useState(false)

  useEffect(() => { checkConnection().then(setConn) }, [])

  async function submit(e) {
    e.preventDefault()
    setMsg(''); setInfo(''); setCanResend(false)
    const em = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(em)) { setMsg('Enter a valid email address.'); return }
    if (password.length < 6) { setMsg('The password must be at least 6 characters.'); return }
    setBusy(true)
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password })
        if (error) { setMsg(explain(error)); setCanResend(/not confirmed/i.test(error.message)) }
      } else {
        const { data, error } = await supabase.auth.signUp({ email: em, password })
        if (error) setMsg(explain(error))
        else if (!data.session) {
          // With "Confirm email" on, no session is returned until the link is opened
          if (data.user && data.user.identities && data.user.identities.length === 0) setMsg('This email already has an account. Choose "Sign in" instead.')
          else { setInfo('Account created. Open the confirmation email, then sign in.'); setCanResend(true); setMode('in') }
        }
      }
    } catch (err) {
      setMsg(explain(err))
    }
    setBusy(false)
  }

  async function resend() {
    setMsg(''); setInfo('')
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase() })
    if (error) setMsg(explain(error)); else setInfo('Confirmation email sent. Check your inbox and spam folder.')
  }

  return (
    <main className="auth">
      <div className="hero">
        <div className="logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-5 6-8 10-10"/></svg>
        </div>
        <h1>Crops-Sikap</h1>
        <p>Crop disease help for growers in Tigaon, Camarines Sur</p>
      </div>
      <div className="card">
        <h2>{mode === 'in' ? 'Sign in' : 'Create your account'}</h2>
        {conn && !conn.ok && <div className="err" role="alert">{conn.message}</div>}
        {conn && conn.ok && !conn.autoconfirm && (
          <p className="mu"></p>
        )}
        <form onSubmit={submit}>
          <label htmlFor="em">Email</label>
          <input id="em" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="pw">Password (at least 6 characters)</label>
          <input id="pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          {msg && <div className="err" role="alert">{msg}</div>}
          {info && <div className="ok" role="status">{info}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
        </form>
        {canResend && <p><a href="#" onClick={(e) => { e.preventDefault(); resend() }}>Send confirmation email again</a></p>}
        <p className="mu">
          {mode === 'in' ? 'New here? ' : 'Already have an account? '}
          <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); setInfo('') }}>
            {mode === 'in' ? 'Create an account' : 'Sign in'}
          </a>
        </p>
      </div>
    </main>
  )
}
