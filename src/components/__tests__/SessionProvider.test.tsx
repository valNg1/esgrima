import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({ getSession: vi.fn(), fetchMyMember: vi.fn(), claimMembership: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { getSession: h.getSession, onAuthStateChange: (cb: (e: string) => void) => { cb('INITIAL_SESSION'); return { data: { subscription: { unsubscribe() {} } } } } } } }))
vi.mock('../../lib/api', () => ({ fetchMyMember: h.fetchMyMember }))
vi.mock('../../lib/onboarding', () => ({ claimMembership: h.claimMembership }))

import SessionProvider from '../SessionProvider'
import { useSession } from '../../lib/session'

function Probe() { const s = useSession(); return <p>{s.loading ? 'loading' : s.member ? `membre:${s.member.role}` : 'non-membre'}</p> }
const mount = () => render(<SessionProvider><Probe /></SessionProvider>)
const user = (over: Record<string, unknown> = {}) => ({ data: { session: { user: { id: 'u', email: 'a@b.c', email_confirmed_at: '2026-12-12', user_metadata: { app: 'esgrima' }, ...over } } } })

beforeEach(() => { Object.values(h).forEach((f) => f.mockReset()) })

describe('SessionProvider — adhésion automatique après confirmation e-mail', () => {
  it('compte créé par ESGRIMA, e-mail confirmé, pas encore membre : adhésion puis rechargement du membre', async () => {
    h.getSession.mockResolvedValue(user())
    h.fetchMyMember.mockResolvedValueOnce(null).mockResolvedValueOnce({ user_id: 'u', role: 'eleve', display_name: null })
    h.claimMembership.mockResolvedValue({ ok: true, role: 'eleve' })
    mount()
    expect(await screen.findByText('membre:eleve')).toBeInTheDocument()
    expect(h.claimMembership).toHaveBeenCalledTimes(1)
    expect(h.claimMembership).toHaveBeenCalledWith()
  })
  it('compte d’une autre application : aucune adhésion automatique', async () => {
    h.getSession.mockResolvedValue(user({ user_metadata: {} }))
    h.fetchMyMember.mockResolvedValue(null)
    mount()
    expect(await screen.findByText('non-membre')).toBeInTheDocument()
    expect(h.claimMembership).not.toHaveBeenCalled()
  })
  it('e-mail non confirmé : aucune adhésion', async () => {
    h.getSession.mockResolvedValue(user({ email_confirmed_at: null }))
    h.fetchMyMember.mockResolvedValue(null)
    mount()
    expect(await screen.findByText('non-membre')).toBeInTheDocument()
    expect(h.claimMembership).not.toHaveBeenCalled()
  })
  it('déjà membre : pas d’appel', async () => {
    h.getSession.mockResolvedValue(user())
    h.fetchMyMember.mockResolvedValue({ user_id: 'u', role: 'admin', display_name: null })
    mount()
    expect(await screen.findByText('membre:admin')).toBeInTheDocument()
    expect(h.claimMembership).not.toHaveBeenCalled()
  })
  it('code refusé : reste non-membre et ne boucle pas', async () => {
    h.getSession.mockResolvedValue(user())
    h.fetchMyMember.mockResolvedValue(null)
    h.claimMembership.mockResolvedValue({ ok: false, reason: 'invalid_invite' })
    mount()
    expect(await screen.findByText('non-membre')).toBeInTheDocument()
    await waitFor(() => expect(h.claimMembership).toHaveBeenCalledTimes(1))
  })
})
