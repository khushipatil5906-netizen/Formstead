import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'

export function AccessGate() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((data) => {
        if (active && data?.authenticated) navigate('/workspace', { replace: true })
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [navigate])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || 'Authentication failed.')
        return
      }
      navigate('/workspace', { replace: true })
    } catch {
      setError('Unable to reach the authentication server.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-[var(--radius-card)] border border-line-strong bg-bg-raised p-7 shadow-sm">
        <div className="flex items-center gap-2.5 text-accent">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-bg-inset">
            <Lock size={17} />
          </div>
          <div>
            <h1 className="font-display text-xl text-ink">Authorized Access</h1>
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ink-faint">
              Private Formstead Workspace
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-dim">
          The planning workspace and backend generation APIs are restricted. Sign in with your server-issued credentials to continue.
        </p>

        {error && (
          <div className="mt-4 rounded border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">
            {error}
          </div>
        )}

        {checking ? (
          <div className="py-8 text-center font-mono text-xs text-ink-faint">Verifying session…</div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div className="space-y-1">
              <label className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ink-dim">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="authorized@example.com"
                className="w-full rounded-[var(--radius-card)] border border-line-strong bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ink-dim">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[var(--radius-card)] border border-line-strong bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full cursor-pointer rounded-[var(--radius-card)] bg-accent px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-accent-hot disabled:opacity-50"
            >
              {busy ? 'Authenticating…' : 'Sign In to Workspace'}
            </button>
          </form>
        )}

        <div className="mt-5 border-t border-line pt-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] uppercase tracking-[0.1em] text-ink-faint hover:text-accent"
          >
            <ArrowLeft size={12} /> Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  )
}
