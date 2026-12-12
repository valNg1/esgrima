import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { fetchSignupMode, signUpFighter } from '../lib/onboarding'

export default function Signup() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<{ available: boolean; inviteRequired: boolean } | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { void fetchSignupMode().then(setMode) }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const out = await signUpFighter({ email, password, displayName, inviteCode })
      if (out.status === 'signed_in') navigate('/', { replace: true })
      else setSentTo(email.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inscription impossible.')
    } finally {
      setBusy(false)
    }
  }

  if (!mode) return <AuthShell title="Créer un compte"><p className="text-sm text-ash">Chargement…</p></AuthShell>
  if (!mode.available) {
    return (
      <AuthShell title="Créer un compte">
        <p className="text-ash">Les inscriptions ne sont pas encore ouvertes.</p>
        <Link className="text-sm underline text-gold-light" to="/login">Retour à la connexion</Link>
      </AuthShell>
    )
  }
  if (sentTo) {
    return (
      <AuthShell title="Vérifie ta boîte mail">
        <p role="status" className="text-bone">Un e-mail de confirmation vient d’être envoyé à {sentTo}. Clique sur le lien qu’il contient pour confirmer ton adresse, puis connecte-toi.</p>
        <p className="text-xs text-ash">Rien reçu ? Regarde dans les courriers indésirables.</p>
        <Link className="btn-primary block text-center" to="/login">Aller à la connexion</Link>
      </AuthShell>
    )
  }
  return (
    <AuthShell title="Créer un compte">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">Nom affiché
          <input className="input mt-1" autoComplete="nickname" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <label className="block text-sm">Email
          <input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Mot de passe
          <input className="input mt-1" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="mt-1 block text-xs text-ash">8 caractères minimum.</span>
        </label>
        {mode.inviteRequired && (
          <label className="block text-sm">Code d’invitation
            <input className="input mt-1 uppercase" autoComplete="off" required value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
            <span className="mt-1 block text-xs text-ash">Bêta privée : ton code t’a été remis par ESGRIMA.</span>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</button>
      </form>
      <p className="text-xs text-ash">Déjà un compte ? <Link className="underline text-gold-light" to="/login">Se connecter</Link></p>
    </AuthShell>
  )
}
