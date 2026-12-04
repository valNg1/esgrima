import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { canManage } from '../lib/roles'
import { supabase } from '../lib/supabase'

export default function AccessGate({ children, staffOnly = false }: { children: ReactNode; staffOnly?: boolean }) {
  const { loading, userId, email, member } = useSession()
  if (loading) return <p className="p-8 text-sm text-stone-500">Chargement…</p>
  if (!userId) return <Navigate to="/login" replace />
  if (!member) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl">Accès ESGRIMA</h1>
        <p className="mt-3 text-stone-600">Le compte {email} n'est pas encore habilité à ESGRIMA. Contacte l'administrateur.</p>
        <button className="btn-secondary mt-6" onClick={() => void supabase.auth.signOut()}>Se déconnecter</button>
      </div>
    )
  }
  if (staffOnly && !canManage(member.role)) {
    return <p className="p-8 text-stone-600">Cette page est réservée aux enseignants (Admin, Dirigeant).</p>
  }
  return <>{children}</>
}
