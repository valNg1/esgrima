// P0 réouvert (recette PO 07/12 sur 6443a44) : chaîne complète Supabase (RLS émulée) > api.listRows >
// fusion des comptes liés > useProgression > moteur XP > affichage Accueil. Seul le client Supabase est simulé.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'
import type { Role } from '../../types'

const ADMIN = 'admin-uid', ELEVE = 'eleve-uid', AUTRE = 'autre-uid'
const links: Record<string, string> = { [ADMIN]: ADMIN, [ELEVE]: ADMIN }
const db: Record<string, { owner_id: string }[]> = {
  esg_techniques: Array.from({ length: 39 }, (_, i) => tech({ id: `t${i}`, name: `Capsule ${i}`, owner_id: ADMIN })),
  // 22 séances Admin (import historique + saisie) = 3 510 min ; 2 séances Élève = 150 min ; total lié 3 660 min = 61 h
  esg_sessions: [
    ...Array.from({ length: 21 }, (_, i) => session({ id: `imp${i}`, owner_id: ADMIN, session_date: `2026-11-${String(i + 1).padStart(2, '0')}`, duration_min: i < 3 ? 360 : 130, technique_ids: [`t${i}`] })),
    session({ id: 'man', owner_id: ADMIN, session_date: '2026-12-05', duration_min: 90 }),
    session({ id: 'e1', owner_id: ELEVE, session_date: '2026-09-28', duration_min: 90 }),
    session({ id: 'e2', owner_id: ELEVE, session_date: '2026-10-02', duration_min: 60 }),
    session({ id: 'x', owner_id: AUTRE, session_date: '2026-10-02', duration_min: 600 }),
  ],
  esg_experiences: [],
}
let me = ELEVE
const staff = [ADMIN]
const linkedOf = (u: string) => Object.keys(links).filter((k) => links[k] === links[u]).concat(links[u] ? [] : [u])
function visible(table: string): unknown[] {
  const rows = db[table] ?? []
  if (table === 'esg_sessions') return rows.filter((r) => linkedOf(me).includes(r.owner_id) || staff.includes(me))
  if (table === 'esg_experiences') return rows.filter((r) => linkedOf(me).includes(r.owner_id))
  return rows
}
let rpcShape: 'scalars' | 'objects' = 'scalars'
vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: (t: string) => {
      const b: Record<string, unknown> = {}
      for (const m of ['select', 'order', 'eq']) b[m] = () => b
      b.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: visible(t), error: null }).then(res)
      return b
    },
    rpc: (fn: string) => {
      if (fn === 'esg_staff_ids') return Promise.resolve({ data: staff, error: null })
      if (fn === 'esg_linked_ids') { const ids = linkedOf(me); return Promise.resolve({ data: rpcShape === 'scalars' ? ids : ids.map((id) => ({ esg_linked_ids: id })), error: null }) }
      return Promise.resolve({ data: null, error: null })
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: me } } }) },
  },
}))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-07' }))

import Dashboard from '../Dashboard'
import { resetPractitionerCache } from '../../lib/practitioner'

async function homeHours(uid: string, role: Role) {
  me = uid
  resetPractitionerCache()
  const value: SessionState = { loading: false, userId: uid, email: `${uid}@x`, member: { user_id: uid, role, display_name: 'Val' }, refresh: async () => {} }
  const r = render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
  const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
  const stat = within(box).getByTestId('stat-hours')
  await waitFor(() => expect(stat.textContent).not.toMatch(/^0 h/))
  const txt = stat.textContent ?? ''
  r.unmount()
  return txt
}
beforeEach(() => { rpcShape = 'scalars' })

describe('Comptes liés — de la base à l’accueil', () => {
  it('Élève : 61 h affichées (séances Admin + Élève), pas 2,5 h', async () => {
    expect(await homeHours(ELEVE, 'eleve')).toMatch(/^61 h/)
  })
  it('Admin : 61 h affichées, mêmes données', async () => {
    expect(await homeHours(ADMIN, 'admin')).toMatch(/^61 h/)
  })
  it('réponse RPC sous forme d’objets : même résultat', async () => {
    rpcShape = 'objects'
    expect(await homeHours(ELEVE, 'eleve')).toMatch(/^61 h/)
  })
  it('autre pratiquant isolé : uniquement ses 10 h', async () => {
    expect(await homeHours(AUTRE, 'eleve')).toMatch(/^10 h/)
  })
})
