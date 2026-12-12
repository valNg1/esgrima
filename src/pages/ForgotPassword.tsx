import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { requestPasswordReset } from '../lib/onboarding'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Mot de passe oublié">
      {sent ? (
        <p role="status" className="text-bone">Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient d’être envoyé.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">Email
            <input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer le lien'}</button>
        </form>
      )}
      <Link className="text-sm underline text-gold-light" to="/login">Retour à la connexion</Link>
    </AuthShell>
  )
}
