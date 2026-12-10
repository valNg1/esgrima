import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import Layout from '../Layout'

vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }))

function renderAs(state: Partial<SessionState>, path = '/') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x@y.z', member: null, refresh: async () => {}, ...state }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Layout /></MemoryRouter></SessionContext.Provider>)
}

describe('Layout — Sprint 1 UX 2.0', () => {
  it('5 entrées principales en mobile', () => {
    renderAs({ member: { user_id: 'u1', role: 'eleve', display_name: 'E' } })
    const nav = screen.getByRole('navigation', { name: /navigation mobile/i })
    expect(within(nav).getAllByRole('link').map((a) => a.textContent?.trim())).toEqual(['Accueil', 'Techniques', 'Progression', 'Entraînement', 'Inspiration'])
  })
  it('second niveau de l’entrée courante (Techniques › Référentiel, ESG-0062 du 10/12)', () => {
    renderAs({ member: { user_id: 'u1', role: 'eleve', display_name: 'E' } }, '/referentiel')
    const sub = screen.getByRole('navigation', { name: 'Techniques' })
    expect(within(sub).getByRole('link', { name: 'Référentiel' })).toHaveAttribute('aria-current', 'page')
    expect(within(sub).getByRole('link', { name: 'Mes techniques' })).toBeInTheDocument()
  })
  it('menu profil : Cours et Administration pour le dirigeant', async () => {
    renderAs({ member: { user_id: 'u1', role: 'dirigeant', display_name: 'D' } })
    await userEvent.click(screen.getAllByRole('button', { name: /profil/i })[0])
    const menu = screen.getAllByRole('navigation', { name: /menu profil/i })[0]
    expect(within(menu).getByRole('link', { name: 'Administration' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Cours' })).toBeInTheDocument()
    expect(screen.getAllByText('Dirigeant').length).toBeGreaterThan(0)
  })
  it('menu profil élève : ni Cours ni Administration', async () => {
    renderAs({ member: { user_id: 'u1', role: 'eleve', display_name: 'E' } })
    await userEvent.click(screen.getAllByRole('button', { name: /profil/i })[0])
    expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Cours' })).toBeNull()
  })
})

describe('P0 07/12 — menu profil', () => {
  it('affiche toujours l’e-mail du compte, même avec un nom affiché', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    renderAs({ member: { user_id: 'u1', role: 'admin', display_name: 'Val' } })
    await userEvent.click(screen.getByRole('button', { name: 'Profil' }))
    const menu = screen.getByRole('navigation', { name: /menu profil/i })
    expect(within(menu).getByText('Val')).toBeInTheDocument()
    expect(within(menu).getByText('x@y.z')).toBeInTheDocument()
  })
})
