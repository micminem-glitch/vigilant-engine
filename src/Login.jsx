import { useState } from 'react'
import { useAuth } from './lib/auth.jsx'
import { SCHOOL } from './config.js'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('in')
  const [role, setRole] = useState('student')
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' })
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const up = mode === 'up'
  const roles = up ? ['teacher', 'admin'] : ['admin', 'teacher', 'student']
  const switchMode = m => { setMode(m); setErr(''); setDone(false); setRole(m === 'up' ? 'teacher' : 'student') }

  async function submit(e) {
    e.preventDefault(); setErr('')
    if (up && f.password.length < 8) return setErr('Use at least 8 characters for the password.')
    if (up && f.password !== f.confirm) return setErr('The two passwords do not match.')
    setBusy(true)
    const msg = up ? await signUp(f.name.trim(), f.email.trim(), f.password, role) : await signIn(f.email.trim(), f.password, role)
    if (msg) setErr(msg); else if (up) setDone(true)
    setBusy(false)
  }
  return (
    <div className="login">
      <div className="brand">
        <div className="mark"><i></i>{SCHOOL}</div>
        <div><h1>One portal for the whole school.</h1><p>Attendance, marks and announcements in one place.</p></div>
        <span className="sub">{up ? 'New accounts are checked by an admin before they can sign in.' : 'Sign in with the account your school gave you.'}</span>
      </div>
      <div className="form"><form className="box" onSubmit={submit}>
        <h2>{up ? 'Create an account' : 'Sign in'}</h2>
        <span className="sub">{up ? 'Choose the role you are applying for.' : 'Choose your role first.'}</span>
        <div className="roles" role="tablist" style={{ gridTemplateColumns: `repeat(${roles.length},1fr)` }}>
          {roles.map(r => <button type="button" key={r} role="tab" aria-selected={r === role} onClick={() => setRole(r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}
        </div>
        {done ? (
          <div className="okmsg" role="status"><b>Request sent.</b><p className="sub" style={{ margin: '6px 0 0' }}>If your email needs confirming, open the link we sent first. Then wait for an admin to approve you. After that, sign in here.</p>
            <button type="button" className="btn full" onClick={() => switchMode('in')}>Back to sign in</button></div>
        ) : <>
          {up && <><label htmlFor="nm">Full name</label><input id="nm" value={f.name} onChange={set('name')} autoComplete="name" required /></>}
          <label htmlFor="em">Email</label><input id="em" type="email" value={f.email} onChange={set('email')} autoComplete="username" required />
          <label htmlFor="pw">Password</label><input id="pw" type="password" value={f.password} onChange={set('password')} autoComplete={up ? 'new-password' : 'current-password'} required />
          {up && <><label htmlFor="cf">Confirm password</label><input id="cf" type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" required /></>}
          <div className="err" role="alert">{err}</div>
          <button className="btn full" disabled={busy}>{busy ? 'Please wait...' : up ? 'Request access' : 'Sign in'}</button>
          <p className="sub" style={{ marginTop: 16, textAlign: 'center' }}>{up ? 'Already approved? ' : 'Teacher or admin without an account? '}
            <button type="button" className="link" onClick={() => switchMode(up ? 'in' : 'up')}>{up ? 'Sign in' : 'Create an account'}</button></p>
        </>}
      </form></div>
    </div>
  )
}
