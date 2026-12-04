import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import Layout from '../Layout'

vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }))

function renderAs(state: Partial<SessionState>) {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x@y.z', member: null, refresh: async () => {}, ...state }
  return render(
    <SessionContext.Provider value={value}>
      <MemoryRouter><Layout /></MemoryRouter>
    </SessionContext.Provider>,
  )
}

describe('Layout', () => {
  it("affiche l'Administration pour le dirigeant", () => {
    renderAs({ member: { user_id: 'u1', role: 'dirigeant', display_name: 'D' } })
    expect(screen.getAllByRole('link', { name: 'Administration' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Dirigeant')).toBeInTheDocument()
  })
  it("masque l'Administration pour l'élève", () => {
    renderAs({ member: { user_id: 'u1', role: 'eleve', display_name: 'E' } })
    expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Bibliothèque' }).length).toBeGreaterThan(0)
  })
})
