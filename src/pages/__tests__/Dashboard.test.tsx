import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', created_at: '2026-12-04T10:00:00Z' }), tech({ id: 't', name: 'Triangle', created_at: '2026-12-04T10:00:00Z' })],
  experiences: [
    experience({ id: '1', technique_id: 'k', rating: 5, feeling: 'reussi', context: 'randori', experienced_on: '2026-12-04', comment: 'verbatim secret' }),
    experience({ id: '2', technique_id: 't', rating: null, feeling: 'difficulte', context: 'drill', experienced_on: '2026-12-03', comment: 'angle trop fermé' }),
  ],
  weeklyVolume: [{ owner_id: 'u1', week_start: '2026-11-30', hours: 4.5, updated_at: '' }],
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-05' }))

import Dashboard from '../Dashboard'

function renderDash() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}

describe('Accueil', () => {
  it('ESG-015 : évaluations compactes (capsule, contexte, étoiles), sans verbatim', async () => {
    renderDash()
    const box = (await screen.findByRole('heading', { name: /mes évaluations/i })).closest('section')!
    expect(box).toHaveTextContent('Kimura')
    expect(box).toHaveTextContent('Randori')
    expect(within(box).getByRole('img', { name: /5 sur 5/i })).toBeInTheDocument()
    expect(box).toHaveTextContent('Difficulté')
    expect(screen.queryByText(/verbatim secret|angle trop fermé/)).toBeNull()
    expect(within(box).getAllByRole('link')[0]).toHaveAttribute('href', '/capsule/k')
  })
  it('ESG-016 : graphique hebdomadaire heures + capsules créées', async () => {
    renderDash()
    const row = await screen.findByRole('listitem', { name: /S49/ })
    expect(row).toHaveTextContent('4,5 h')
    expect(row).toHaveTextContent('2 capsules')
  })
})
