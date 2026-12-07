import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import Layout from '../Layout'

vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }))

describe('Navigation mobile', () => {
  it('Sprint 1 UX 2.0 : barre du bas = Accueil, Techniques, Progression, Entraînement, Inspiration', () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Layout /></MemoryRouter></SessionContext.Provider>)
    const bar = screen.getByRole('navigation', { name: /navigation mobile/i })
    expect([...bar.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/', '/bibliotheque', '/progression', '/journal', '/inspiration'])
  })
})
