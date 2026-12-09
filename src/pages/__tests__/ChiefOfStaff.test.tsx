import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import type { Role } from '../../types'
import { tech, experience } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'admin', mastery: 4 }), tech({ id: 't', name: 'Triangle', owner_id: 'admin' }), tech({ id: 'o', name: 'Ma technique', owner_id: 'me' })],
  experiences: [experience({ id: '1', technique_id: 'k', owner_id: 'me', rating: 2, experienced_on: '2026-12-02' }), experience({ id: '2', technique_id: 't', owner_id: 'admin', rating: 1, experienced_on: '2026-12-02' })],
}
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]), fetchStaffIds: () => Promise.resolve(['admin']), insertRow: vi.fn(), updateRow: vi.fn(), deleteRow: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-05' }))
import ChiefOfStaff from '../ChiefOfStaff'

function as(role: Role, user: string) {
  const value: SessionState = { loading: false, userId: user, email: 'x', member: { user_id: user, role, display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><ChiefOfStaff /></MemoryRouter></SessionContext.Provider>)
}

describe('Chief of Staff — révision de l’élève', () => {
  it('capsules partagées éligibles, à partir de ses propres évaluations', async () => {
    as('eleve', 'me')
    const box = (await screen.findByRole('heading', { name: /à réviser/i })).closest('section')!
    const items = await within(box).findAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Kimura')
    expect(items[0]).toHaveTextContent(/jugée difficile \(2★\)/i)
    expect(box).toHaveTextContent('Triangle')
    expect(box).toHaveTextContent(/jamais pratiquée/i)
    expect(within(items[0]).getByRole('link', { name: /réviser kimura/i })).toHaveAttribute('href', '/capsule/k?onglet=experiences')
  })
  it('pas de « Révisée » qui modifierait une capsule partagée ; conservé pour ses propres capsules', async () => {
    as('eleve', 'me')
    const box = (await screen.findByRole('heading', { name: /à réviser/i })).closest('section')!
    await within(box).findAllByRole('listitem')
    expect(within(box).queryByRole('button', { name: /marquer kimura révisée/i })).toBeNull()
    expect(within(box).getByRole('button', { name: /marquer ma technique révisée/i })).toBeInTheDocument()
  })
  it('pas de niveau de maîtrise de l’Admin affiché à l’élève', async () => {
    as('eleve', 'me')
    await screen.findAllByRole('link', { name: /réviser/i })
    expect(screen.queryByText(/maîtris/i)).toBeNull()
  })
})

describe('Chief of Staff — priorités de l’élève', () => {
  it('bibliothèque partagée : pas de « Initialiser la bibliothèque » ni des notes à valider du professeur', async () => {
    db.techniques = [...db.techniques, tech({ id: 'u', name: 'Incertaine', owner_id: 'admin', uncertain: true })]
    as('eleve', 'me')
    await screen.findAllByRole('link', { name: /réviser/i })
    expect(screen.queryByText(/initialiser la bibliothèque/i)).toBeNull()
    expect(screen.queryByText(/note.* à valider/i)).toBeNull()
  })
})

describe('Sprint GARRA — Chief of Staff moteur de motivation', () => {
  it('3 missions maximum, calculées sur les données de l’élève, avec bénéfice', async () => {
    localStorage.clear()
    as('eleve', 'me')
    const box = (await screen.findByRole('heading', { name: /mes objectifs/i })).closest('section')!
    const links = await within(box).findAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    expect(links.length).toBeLessThanOrEqual(3)
    expect(box).toHaveTextContent(/Consolide Kimura/)
    expect(box).toHaveTextContent(/Accomplissement Spécialiste/)
    expect(box).not.toHaveTextContent(/\bXP\b/)
    expect(box).not.toHaveTextContent(/Ma technique d’un autre/)
  })
})
