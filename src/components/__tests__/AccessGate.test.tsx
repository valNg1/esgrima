import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import AccessGate from '../AccessGate'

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

describe('AccessGate', () => {
  it('affiche un chargement', () => {
    renderGate({ loading: true })
    expect(screen.getByText(/chargement/i)).toBeInTheDocument()
  })
  it('redirige vers /login sans session', () => {
    renderGate({})
    expect(screen.getByText('page login')).toBeInTheDocument()
  })
  it('refuse un compte Everboarding non habilité à ESGRIMA', () => {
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
