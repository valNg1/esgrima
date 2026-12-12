import Visual from '../components/Visual'
import { Wordmark } from '../components/Layout'
import { visualUrl } from '../lib/visuals'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
      <Visual src={visualUrl('login-hero')} className="hidden lg:block">
        <div className="flex h-full flex-col justify-between p-12">
          <Wordmark className="text-5xl" />
          <div>
            <p className="font-fight text-6xl text-bone">Apprendre,<br />pratiquer,<br /><span className="text-gold">transmettre.</span></p>
            <span className="brush mt-2 block h-4 w-56" aria-hidden="true" />
            <p className="mt-8 max-w-sm text-ash">Progression en Jiu-Jitsu brésilien, capitalisation technique et accompagnement pédagogique.</p>
          </div>
          <p className="text-xs text-ash">Un projet Everboarding</p>
        </div>
      </Visual>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <p className="lg:hidden"><Wordmark className="text-5xl" /><span className="mt-1 block text-xs uppercase tracking-[0.35em] text-ash">Jiu-Jitsu brésilien</span></p>
          <h1 className="font-display text-3xl text-bone">Connexion</h1>
          <p className="text-sm text-stone-500 lg:hidden">Esgrima — Apprendre, pratiquer, transmettre.</p>
          <label className="block text-sm">Email
            <input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">Mot de passe
            <input className="input mt-1" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
          <p className="text-sm"><Link className="underline text-gold-light" to="/mot-de-passe-oublie">Mot de passe oublié ?</Link></p>
          <p className="text-xs text-stone-500">Bêta privée : <Link className="underline text-gold-light" to="/inscription">Créer un compte</Link> avec un code d'invitation.</p>
        </form>
      </section>
    </div>
  )
}
