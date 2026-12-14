import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import AccessGate from '../AccessGate'

const claimMembership = vi.hoisted(() => vi.fn())
const fetchSignupMode = vi.hoisted(() => vi.fn())
vi.mock('../../lib/onboarding', () => ({ claimMembership, fetchSignupMode }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }))

function renderGate(state: Partial<SessionState>, staffOnly = false) {
  const value: SessionState = { loading: false, userId: null, email: null, member: null, refresh: async () => {}, ...state }
  return render(
    <SessionContext.Provider value={value}>
      <MemoryRouter initialEntries={['/x']}>
        <Routes>
          <Route path="/login" element={<p>page login</p>} />
          <Route path="/x" element={<AccessGate staffOnly={staffOnly}><p>contenu protégé</p></AccessGate>} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
}

beforeEach(() => { fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: true }) })

describe('AccessGate', () => {
  it('affiche un chargement', () => {
    renderGate({ loading: true })
    expect(screen.getByText(/chargement/i)).toBeInTheDocument()
  })
  it('redirige vers /login sans session', () => {
    renderGate({})
    expect(screen.getByText('page login')).toBeInTheDocument()
  })
  it('refuse un compte Everboarding non habilité à Esgrima', () => {
    renderGate({ userId: 'u', email: 'a@b.c' })
    expect(screen.getByText(/pas encore habilité/i)).toBeInTheDocument()
    expect(screen.queryByText('contenu protégé')).toBeNull()
  })
  it('laisse passer un membre', () => {
    renderGate({ userId: 'u', member: { user_id: 'u', role: 'eleve', display_name: null } })
    expect(screen.getByText('contenu protégé')).toBeInTheDocument()
  })
  it("bloque une page staff pour l'élève", () => {
    renderGate({ userId: 'u', member: { user_id: 'u', role: 'eleve', display_name: null } }, true)
    expect(screen.getByText(/réservé/i)).toBeInTheDocument()
  })
  it('ouvre une page staff au dirigeant', () => {
    renderGate({ userId: 'u', member: { user_id: 'u', role: 'dirigeant', display_name: null } }, true)
    expect(screen.getByText('contenu protégé')).toBeInTheDocument()
  })
})

describe('AccessGate — activation par code d’invitation', () => {
  it('saisit un code, appelle le serveur et rafraîchit la session', async () => {
    claimMembership.mockResolvedValue({ ok: true, role: 'eleve' })
    const refresh = vi.fn(async () => {})
    renderGate({ userId: 'u', email: 'a@b.c', refresh })
    await userEvent.type(await screen.findByLabelText(/code d.invitation/i), 'abc123')
    await userEvent.click(screen.getByRole('button', { name: /activer mon accès/i }))
    expect(claimMembership).toHaveBeenCalledWith('abc123')
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })
  it('code invalide : message clair, session non rafraîchie', async () => {
    claimMembership.mockResolvedValue({ ok: false, reason: 'invalid_invite' })
    const refresh = vi.fn(async () => {})
    renderGate({ userId: 'u', email: 'a@b.c', refresh })
    await userEvent.type(await screen.findByLabelText(/code d.invitation/i), 'nope')
    await userEvent.click(screen.getByRole('button', { name: /activer mon accès/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalide, expiré ou déjà utilisé/i)
    expect(refresh).not.toHaveBeenCalled()
  })
  it('e-mail non confirmé : invite à confirmer', async () => {
    claimMembership.mockResolvedValue({ ok: false, reason: 'email_not_confirmed' })
    renderGate({ userId: 'u', email: 'a@b.c' })
    await userEvent.type(await screen.findByLabelText(/code d.invitation/i), 'x')
    await userEvent.click(screen.getByRole('button', { name: /activer mon accès/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/confirme ton adresse e-mail/i)
  })
  it('inscription ouverte sans code : aucun champ code d’invitation, activation sans code', async () => {
    fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: false })
    claimMembership.mockResolvedValue({ ok: true, role: 'eleve' })
    const refresh = vi.fn(async () => {})
    renderGate({ userId: 'u', email: 'a@b.c', refresh })
    const btn = await screen.findByRole('button', { name: /activer mon accès/i })
    expect(screen.queryByLabelText(/code d’invitation/i)).toBeNull()
    await userEvent.click(btn)
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(claimMembership).toHaveBeenLastCalledWith(undefined)
  })
  it('bêta privée : le champ code reste affiché et obligatoire', async () => {
    fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: true })
    renderGate({ userId: 'u', email: 'a@b.c' })
    expect(await screen.findByLabelText(/code d’invitation/i)).toBeRequired()
  })
  it('message dédié en cas de limite d’inscriptions atteinte', async () => {
    fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: false })
    claimMembership.mockResolvedValue({ ok: false, reason: 'signup_rate_limited' })
    renderGate({ userId: 'u', email: 'a@b.c' })
    await userEvent.click(await screen.findByRole('button', { name: /activer mon accès/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/trop d’inscriptions/i)
  })
})
