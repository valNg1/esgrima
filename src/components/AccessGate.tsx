import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { canManage } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { claimMembership, fetchSignupMode } from '../lib/onboarding'

const CLAIM_MESSAGES: Record<string, string> = {
  invalid_invite: 'Code d’invitation invalide, expiré ou déjà utilisé.',
  email_not_confirmed: 'Confirme ton adresse e-mail (lien reçu par e-mail), puis réessaie.',
  not_authenticated: 'Ta session a expiré : reconnecte-toi.',
  signup_closed: 'Les inscriptions ne sont pas encore ouvertes.',
  signup_rate_limited: 'Trop d’inscriptions en ce moment. Réessaie dans une heure.',
  unknown: 'Activation impossible pour le moment. Réessaie dans quelques minutes.',
}

function ClaimForm({ refresh }: { refresh: () => Promise<void> }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [inviteRequired, setInviteRequired] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    void fetchSignupMode().then((m) => { if (alive) setInviteRequired(m.inviteRequired) })
    return () => { alive = false }
  }, [])
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const out = await claimMembership(inviteRequired ? code : undefined)
    if (out.ok) await refresh()
    else setError(CLAIM_MESSAGES[out.reason])
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-3 text-left">
      {inviteRequired && (
        <label className="block text-sm">Code d’invitation
          <input className="input mt-1 uppercase" autoComplete="off" required value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary w-full" disabled={busy || inviteRequired === null}>Activer mon accès</button>
    </form>
  )
}

export default function AccessGate({ children, staffOnly = false }: { children: ReactNode; staffOnly?: boolean }) {
  const { loading, userId, email, member, refresh } = useSession()
  if (loading) return <p className="p-8 text-sm text-stone-500">Chargement…</p>
  if (!userId) return <Navigate to="/login" replace />
  if (!member) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl">Accès Esgrima</h1>
        <p className="mt-3 text-stone-600">Le compte {email} n'est pas encore habilité à Esgrima. Active ton accès ci-dessous (un code d’invitation peut être demandé pendant la bêta privée).</p>
        <ClaimForm refresh={refresh} />
        <button className="btn-secondary mt-6" onClick={() => void supabase.auth.signOut()}>Se déconnecter</button>
      </div>
    )
  }
  if (staffOnly && !canManage(member.role)) {
    return <p className="p-8 text-stone-600">Cette page est réservée aux enseignants (Admin, Dirigeant).</p>
  }
  return <>{children}</>
}
