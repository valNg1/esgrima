import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { roleLabel } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { deleteMyAccount, type DeleteFailure } from '../lib/onboarding'

const REFUSALS: Record<DeleteFailure, string> = {
  staff_account: 'Les comptes enseignants (Admin, Dirigeant) se suppriment par l’administrateur.',
  linked_account: 'Ce compte est lié à un autre compte : contacte l’administrateur pour le supprimer.',
  not_member: 'Aucune donnée Esgrima à supprimer pour ce compte.',
  not_authenticated: 'Ta session a expiré : reconnecte-toi puis réessaie.',
  unknown: 'Suppression impossible pour le moment. Réessaie dans quelques minutes.',
}

export default function Account() {
  const { email, member } = useSession()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    setError(null)
    const out = await deleteMyAccount()
    if (!out.ok) {
      setError(REFUSALS[out.reason])
      setBusy(false)
      return
    }
    await supabase.auth.signOut().catch(() => undefined)
    navigate('/login', { replace: true })
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <h1 className="font-fight text-4xl text-bone">Mon compte</h1>
        <p className="mt-2 text-ash">{email}{member && <> · {roleLabel(member.role)}</>}</p>
      </header>
      <section aria-label="Supprimer mon compte" className="card space-y-3 p-4 sm:p-6">
        <h2 className="font-display text-2xl text-bone">Supprimer mon compte et mes données</h2>
        <p className="text-sm text-ash">Cette action est définitive : tes séances, techniques, évaluations et ton profil combattant sont effacés. Elle ne peut pas être annulée.</p>
        <label className="block text-sm">Tape SUPPRIMER pour confirmer
          <input className="input mt-1" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button type="button" className="btn-secondary border-red-500 text-red-400" disabled={confirm !== 'SUPPRIMER' || busy} onClick={() => void remove()}>Supprimer définitivement</button>
      </section>
    </div>
  )
}
