import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Mail, Lock, User, FileText, ListChecks, Network, Sparkles } from 'lucide-react'
import { Logo } from './ui'
import { useApp } from './store'
import { api, setToken } from './api'

export function Auth({ mode }) {
  const su = mode === 'signup'
  const nav = useNavigate()
  const { load, say } = useApp()
  const [busy, setBusy] = useState(false)

  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' })
  const [e, setE] = useState({})
  const [forgot, setForgot] = useState(false)

  const ch = k => v => setF({ ...f, [k]: v.target.value })

  const submit = async ev => {
    ev.preventDefault()
    const x = {}
    if (su && f.name.trim().length < 2) x.name = 'Enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter a valid email address.'
    if (f.pw.length < 8) x.pw = 'Use at least 8 characters.'
    if (su && f.pw2 !== f.pw) x.pw2 = 'Passwords do not match.'
    setE(x)
    if (Object.keys(x).length) return
    setBusy(true)
    try {
      const body = su ? { name: f.name, email: f.email, password: f.pw } : { email: f.email, password: f.pw }
      const r = await api(su ? '/auth/register' : '/auth/login', { method: 'POST', body })
      setToken(r.token)
      await load()
      nav('/app')
    } catch (x) { say(x.message) }
    setBusy(false)
  }

  const Fld = (k, label, I, type = 'text', auto) => (
    <div>
      <label className="mb-1 block text-sm font-medium" htmlFor={k}>{label}</label>
      <div className="relative">
        <I size={16} className="absolute left-3 top-3 text-slate2" />
        <input id={k} type={type} autoComplete={auto} className="field !pl-9"
          value={f[k]} onChange={ch(k)} aria-invalid={!!e[k]} />
      </div>
      {e[k] && <p className="mt-1 text-xs text-bad">{e[k]}</p>}
    </div>
  )

  return (
    <div className="grid min-h-screen md:grid-cols-[1.05fr_1fr]">
      {/* LEFT BRAND PANEL WITH VISIBLE FLOATING ANIMATION */}
      <div className="auth-motion-panel relative hidden overflow-hidden bg-navy p-12 text-beige md:flex md:flex-col md:justify-between">
        <div className="auth-motion-layer absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="auth-glow auth-glow-a" />
          <div className="auth-glow auth-glow-b" />
          <div className="auth-glow auth-glow-c" />

          <div className="auth-orbit auth-orbit-a" />
          <div className="auth-orbit auth-orbit-b" />
          <div className="auth-orbit auth-orbit-c" />

          <div className="auth-diamond auth-diamond-a" />
          <div className="auth-diamond auth-diamond-b" />

          <div className="auth-float-label auth-label-confirmed">
            <span className="auth-status-dot auth-status-green" /> CONFIRMED
          </div>
          <div className="auth-float-label auth-label-unclear">
            <span className="auth-status-dot auth-status-amber" /> UNCLEAR
          </div>
          <div className="auth-float-label auth-label-missing">
            <span className="auth-status-dot auth-status-red" /> MISSING
          </div>

          {Array.from({ length: 32 }).map((_, i) => (
            <span
              key={i}
              className={`auth-spark ${i % 5 === 0 ? 'auth-spark-large' : ''}`}
              style={{
                left: `${(i * 37 + 5) % 96}%`,
                top: `${(i * 53 + 7) % 94}%`,
                animationDelay: `${(i % 12) * -0.55}s`,
                animationDuration: `${4.5 + (i % 5)}s`
              }}
            />
          ))}

          <div className="auth-connection auth-connection-a" />
          <div className="auth-connection auth-connection-b" />

          <div className="auth-floating-icon auth-icon-file"><FileText size={42} /></div>
          <div className="auth-floating-icon auth-icon-list"><ListChecks size={50} /></div>
          <div className="auth-floating-icon auth-icon-network"><Network size={58} /></div>
          <div className="auth-floating-icon auth-icon-spark"><Sparkles size={30} /></div>
        </div>

        <div className="relative z-10">
          <Link to="/"><Logo light /></Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-gold">
            Clarity before commitment
          </p>
          <h2 className="max-w-sm text-4xl font-bold leading-tight">
            Before you build it, understand it.
          </h2>
          <p className="mt-4 max-w-sm text-silver">
            Sort every client request into confirmed, unclear and missing, then send back the right questions.
          </p>
        </div>

        <p className="relative z-10 text-xs text-silver">
          Your projects are private to your account.
        </p>
      </div>

      {/* RIGHT AUTHENTICATION FORM */}
      <div className="flex items-center justify-center bg-paper p-6">
        <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4">
          <Link to="/" className="md:hidden"><Logo /></Link>
          <h1 className="text-3xl font-bold">{su ? 'Create your account' : 'Welcome back'}</h1>
          {su && Fld('name', 'Full name', User, 'text', 'name')}
          {Fld('email', 'Email', Mail, 'email', 'email')}
          {Fld('pw', 'Password', Lock, 'password', 'new-password')}
          {su && Fld('pw2', 'Confirm password', Lock, 'password')}

          {!su && (
            <button type="button" onClick={() => setForgot(true)} className="text-sm text-slate2 underline">
              Forgot password?
            </button>
          )}

          <button disabled={busy} className="gold-btn w-full py-3 disabled:opacity-60">{su ? 'Create Account' : 'Sign In'}</button>

          <p className="text-center text-sm text-slate2">
            {su ? 'Already have an account?' : 'New to BriefReady?'}{' '}
            <Link className="font-semibold text-navy underline" to={su ? '/signin' : '/signup'}>
              {su ? 'Sign In' : 'Create Account'}
            </Link>
          </p>
        </form>
      </div>

      {forgot && (
        <div role="dialog" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="metal w-full max-w-sm space-y-3 p-6">
            <h3 className="text-lg font-bold">Reset password</h3>
            <p className="text-sm text-slate2">We will email you a reset link that lasts 30 minutes.</p>
            <input aria-label="Email" className="field" placeholder="you@example.com"
              value={f.email} onChange={ch('email')} />
            <div className="flex justify-end gap-2">
              <button className="btn btn-o" onClick={() => setForgot(false)}>Close</button>
              <button className="btn" onClick={() => {
                api('/auth/forgot-password', { method: 'POST', body: { email: f.email } })
                  .then(() => { setForgot(false); say('If that account exists, a reset link was sent.') })
                  .catch(x => say(x.message))
              }}>Send reset link</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function Reset() {
  const [pw, setPw] = useState('')
  const [q] = useSearchParams()
  const nav = useNavigate()
  const { say } = useApp()
  const go = e => {
    e.preventDefault()
    api('/auth/reset-password', { method: 'POST', body: { token: q.get('token') || '', password: pw } })
      .then(() => { say('Password reset. Sign in with the new one.'); nav('/signin') })
      .catch(x => say(x.message))
  }
  return (
    <form onSubmit={go} className="mx-auto max-w-sm space-y-4 p-6 pt-24">
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <input type="password" minLength="8" required aria-label="New password" className="field" value={pw} onChange={e => setPw(e.target.value)} />
      <button className="gold-btn w-full py-3">Reset password</button>
    </form>
  )
}
