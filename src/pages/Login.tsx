import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (err) {
      setError('Identifiants incorrects ou compte non activé.')
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-brand-green p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
        <p className="relative font-display text-2xl tracking-[0.3em]">ESGRIMA<span className="text-brand-yellow">.</span></p>
        <div className="relative">
          <p className="font-display text-5xl leading-tight">Apprendre,<br />pratiquer,<br /><span className="text-brand-yellow">transmettre.</span></p>
          <p className="mt-6 max-w-sm text-white/75">Progression en Jiu-Jitsu brésilien, capitalisation technique et accompagnement pédagogique.</p>
        </div>
        <p className="relative text-xs text-white/60">Un projet Everboarding</p>
      </section>
      <section className="flex items-center justify-center bg-sand p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <p className="font-display text-xl tracking-[0.3em] text-brand-green lg:hidden">ESGRIMA<span className="text-brand-yellow">.</span></p>
          <h1 className="font-display text-3xl">Connexion</h1>
          <p className="text-sm text-stone-500 lg:hidden">ESGRIMA — Apprendre, pratiquer, transmettre.</p>
          <label className="block text-sm">Email
            <input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">Mot de passe
            <input className="input mt-1" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
          <p className="text-xs text-stone-500">Accès sur invitation. Les comptes sont gérés par l'administrateur.</p>
        </form>
      </section>
    </div>
  )
}
