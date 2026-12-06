import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session, giftEvent, gift } from '../../test/fixtures'
import type { Role } from '../../types'

let db: Record<string, unknown[]> = {}
function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof' })],
    experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5, comment: 'verbatim secret' }),
      experience({ id: '2', technique_id: 't', rating: 2, comment: 'angle trop fermé' }),
      experience({ id: '3', technique_id: 'k', rating: 5, owner_id: 'autre' }),
    ],
    sessions: [
      session({ id: 's1', session_date: '2026-12-01', duration_min: 300, rating: null }),
      session({ id: 's2', session_date: '2026-11-25', duration_min: 180, rating: 4 }),
      session({ id: 'x', session_date: '2026-12-02', duration_min: 900, owner_id: 'autre', rating: null }),
    ],
    weeklyVolume: [{ owner_id: 'prof', week_start: '2026-11-30', hours: 12, updated_at: '' }],
    giftEvents: [giftEvent({ id: 'g', gift_id: 'c1' })],
    giftCatalog: [gift({ id: 'c1', title: 'Les origines du JJB' })],
  }
}
seed()
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import Dashboard from '../Dashboard'

function renderDash(role: Role = 'eleve') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}

describe('Accueil — Fighter Identity', () => {
  it('ordre strict : identité du Fighter, accomplissements, à toi de jouer, vie du club', async () => {
    const { container } = renderDash()
    await screen.findByRole('region', { name: /fighter identity/i })
    expect([...container.querySelectorAll('[data-home]')].map((e) => e.getAttribute('data-home'))).toEqual(['identite', 'accomplissements', 'a-toi-de-jouer', 'vie-du-club'])
  })

  it('bloc 1 : identité, médaillon, statut, total XP, prochain statut, progression et XP restants', async () => {
    renderDash()
    const id = await screen.findByRole('region', { name: /fighter identity/i })
    expect(id).toHaveTextContent('Val')
    expect(within(id).getByRole('img', { name: /médaillon practitioner/i })).toBeInTheDocument()
    expect(within(id).getByRole('heading', { name: 'Practitioner' })).toBeInTheDocument()
    expect(id).toHaveTextContent(/120\s*XP/)
    expect(id).toHaveTextContent(/Fighter/)
    expect(within(id).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '10')
    expect(id).toHaveTextContent(/180\s*XP/)
  })

  it('heures collectives du club jamais comptées dans mes XP', async () => {
    renderDash()
    const id = await screen.findByRole('region', { name: /fighter identity/i })
    expect(id).not.toHaveTextContent(/240\s*XP/)
  })

  it('bloc 2 : temps sur le tatami et capsules complétées, avec leurs XP et les détails accessibles', async () => {
    renderDash()
    const b = await screen.findByRole('region', { name: /mes accomplissements/i })
    const mats = within(b).getByRole('link', { name: /tatami/i })
    expect(mats).toHaveAttribute('href', '/intensite')
    expect(mats).toHaveTextContent('8 h')
    expect(mats).toHaveTextContent(/80\s*XP/)
    const caps = within(b).getByRole('link', { name: /capsules/i })
    expect(caps).toHaveAttribute('href', '/bagage')
    expect(caps).toHaveTextContent('2')
    expect(caps).toHaveTextContent(/40\s*XP/)
    expect(b.querySelectorAll('svg[data-chart]')).toHaveLength(0)
  })

  it('bloc 3 : au plus 3 actions cliquables, chacune avec son bénéfice et ses XP', async () => {
    renderDash()
    const play = await screen.findByRole('region', { name: /à toi de jouer/i })
    const links = within(play).getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    expect(links.length).toBeLessThanOrEqual(3)
    for (const l of links) expect(l).toHaveTextContent(/\+\d+ XP/)
  })

  it('bloc 4 : vie du club en accès secondaire (planning, Culture JJB, Presentes)', async () => {
    renderDash()
    const club = await screen.findByRole('region', { name: /vie du fighting club/i })
    expect(within(club).getByRole('link', { name: /planning/i })).toHaveAttribute('href', '/planning')
    expect(within(club).getByRole('link', { name: /culture jjb/i })).toHaveAttribute('href', '/culture')
    expect(within(club).getByRole('link', { name: /presentes/i })).toHaveTextContent(/1 cadeau/)
  })

  it('aucun verbatim ni classement entre membres', async () => {
    renderDash('admin')
    await screen.findByRole('region', { name: /fighter identity/i })
    expect(screen.queryByText(/verbatim secret|angle trop fermé/)).toBeNull()
    expect(screen.queryByText(/classement/i)).toBeNull()
  })

  it('nouveau membre sans historique : Rookie, 0 XP, et des actions pour démarrer', async () => {
    db = { techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' })], experiences: [], sessions: [], weeklyVolume: [], giftEvents: [], giftCatalog: [] }
    renderDash()
    const id = await screen.findByRole('region', { name: /fighter identity/i })
    expect(within(id).getByRole('heading', { name: 'Rookie' })).toBeInTheDocument()
    expect(id).toHaveTextContent(/0\s*XP/)
    const play = screen.getByRole('region', { name: /à toi de jouer/i })
    expect(within(play).getByRole('link', { name: /kimura/i })).toHaveAttribute('href', '/capsule/k?onglet=experiences')
    seed()
  })
})
