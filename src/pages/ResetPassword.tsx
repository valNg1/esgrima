import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { supabase } from '../lib/supabase'
import { updatePassword } from '../lib/onboarding'

export default function ResetPassword() {
  const [ready, setReady] = useState<boolean | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)))
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') setReady(true) })
    return () => data.subscription.unsubscribe()
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password !== confirm) { setError('Les deux mots de passe ne correspondent pas.'); return }
    setBusy(true)
    try {
      await updatePassword(password)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mot de passe non modifié.')
    } finally {
      setBusy(false)
    }
  }

  if (ready === null) return <AuthShell title="Nouveau mot de passe"><p className="text-sm text-ash">Chargement…</p></AuthShell>
  if (!ready) {
    return (
      <AuthShell title="Nouveau mot de passe">
        <p className="text-ash">Lien invalide ou expiré.</p>
        <Link className="underline text-gold-light" to="/mot-de-passe-oublie">Demander un nouveau lien</Link>
      </AuthShell>
    )
  }
  return (
    <AuthShell title="Nouveau mot de passe">
      {done ? (
        <>
          <p role="status" className="text-bone">Mot de passe modifié. Tu es connecté.</p>
          <Link className="btn-primary block text-center" to="/">Aller à l’accueil</Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">Nouveau mot de passe
            <input className="input mt-1" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="block text-sm">Confirmer le mot de passe
            <input className="input mt-1" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        </form>
      )}
    </AuthShell>
  )
}
