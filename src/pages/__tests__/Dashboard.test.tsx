import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session, giftEvent, gift } from '../../test/fixtures'
import type { Role } from '../../types'

let db: Record<string, unknown[]> = {}
function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof' }), tech({ id: 'o', name: 'Omoplata', owner_id: 'prof', created_at: '2026-11-20T00:00:00Z' })],
    experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5, comment: 'verbatim secret', experienced_on: '2026-11-10' }),
      experience({ id: '2', technique_id: 't', rating: 2, comment: 'angle trop fermé', experienced_on: '2026-12-02' }),
      experience({ id: '3', technique_id: 'k', rating: 5, owner_id: 'autre' }),
    ],
    sessions: [
      session({ id: 's1', session_date: '2026-12-01', duration_min: 120 }),
      session({ id: 's2', session_date: '2026-11-25', duration_min: 60 }),
      session({ id: 'x', session_date: '2026-12-02', duration_min: 900, owner_id: 'autre' }),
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
beforeEach(() => { localStorage.clear(); seed() })

describe('Accueil GARRA — expérience de motivation', () => {
  it('ordre strict : 01 Minha Jornada, 02 Garra, 03 Conquistas, 04 Bora treinar!', async () => {
    const { container } = renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect([...container.querySelectorAll('[data-home]')].map((e) => e.getAttribute('data-home'))).toEqual(['jornada', 'garra', 'conquistas', 'bora-treinar'])
  })
  it('01 : statut, médaillon, XP réels, prochain statut, conditions restantes, lien pédagogique', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByRole('img', { name: /médaillon rookie/i })).toBeInTheDocument()
    expect(within(box).getByRole('heading', { name: 'Rookie' })).toBeInTheDocument()
    // 3 h = 30 XP ; 2 techniques = 40 XP ; 0 consolidation
    expect(box).toHaveTextContent('70 points d’expérience')
    expect(box).toHaveTextContent(/Prochain statut\s*:\s*Practitioner/)
    expect(within(box).getByText(/3 \/ 100 h/)).toBeInTheDocument()
    expect(within(box).getByText(/2 \/ 10/)).toBeInTheDocument()
    expect(within(box).getByRole('link', { name: /comprendre ma progression/i })).toHaveAttribute('href', '/progression')
    expect(within(box).getByRole('progressbar', { name: /practitioner/i })).toHaveAttribute('aria-valuenow', '3')
  })
  it('02 : Garra hebdomadaire, score, accompli et effort restant', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon engagement/i })
    // 1 séance /2, 1 nouvelle technique (Triangle) /1, 0 consolidation /1 → 50 %
    expect(within(box).getByRole('meter', { name: /mon engagement de la semaine/i })).toHaveAttribute('aria-valuenow', '50')
    expect(box).toHaveTextContent('1/2')
    expect(box).toHaveTextContent(/Encore 1 entraînement et 1 consolidation/)
  })
  it('02 : semaine de repos sans culpabilité, réglage des objectifs', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon engagement/i })
    await userEvent.click(within(box).getByRole('button', { name: /ajuster/i }))
    await userEvent.click(within(box).getByRole('button', { name: /retirer un entraînement/i }))
    expect(within(box).getByRole('meter', { name: /mon engagement de la semaine/i })).toHaveAttribute('aria-valuenow', '67')
    await userEvent.click(within(box).getByRole('checkbox', { name: /semaine de repos/i }))
    expect(within(box).queryByRole('meter')).toBeNull()
    expect(box).toHaveTextContent(/repos/i)
  })
  it('03 : prochaine distinction et accès à la collection', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mes accomplissements/i })
    expect(within(box).getByRole('link', { name: /voir la collection/i })).toHaveAttribute('href', '/conquistas')
    expect(box).toHaveTextContent(/Ténacité/)
    expect(box).toHaveTextContent(/La régularité dans la durée/)
  })
  it('04 : trois missions maximum, cliquables, avec bénéfice', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mes objectifs/i })
    const links = within(box).getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    expect(links.length).toBeLessThanOrEqual(3)
    for (const l of links) expect(l.textContent).toMatch(/pts|engagement|Accomplissement|Statut/)
  })
  it('anciens indicateurs absents de l’accueil (intensité, collectif, bagage, évaluations, vie du club)', async () => {
    renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(screen.queryByText(/Temps sur le tatami|Capsules complétées|Volume collectif|Mes évaluations|Vie du Fighting Club|Planning du club/i)).toBeNull()
    expect(screen.queryByText('12 h')).toBeNull()
    expect(screen.queryByText(/verbatim secret|angle trop fermé/)).toBeNull()
  })
  it('isolation : les 15 h d’un autre membre ne comptent pas', async () => {
    renderDash('admin')
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(box).toHaveTextContent('70 points d’expérience')
  })
  it('membre sans historique : Rookie, 0 XP, rien d’imposé', async () => {
    db = { ...db, sessions: [], experiences: [] }
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(box).toHaveTextContent('0 points d’expérience')
    expect(within(await screen.findByRole('region', { name: /mon engagement/i })).getByRole('meter', { name: /mon engagement/i })).toHaveAttribute('aria-valuenow', '0')
  })
})

describe('P0 07/12 — compte actif identifiable (deux comptes nommés « Val »)', () => {
  it('l’accueil affiche le rôle et l’e-mail du compte connecté', async () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'val@exemple.fr', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByTestId('active-account')).toHaveTextContent(/Val · Admin · val@exemple\.fr/)
  })
})
