// RW-0001 (FCT-01), ordre DT du 09/12 : panneaux cliquables, Ma progression, profil alimenté par les notes d'efficacité.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const assessment = (technique_id: string, efficacy: number | null, preference: number | null = null) =>
  ({ user_id: 'u1', technique_id, efficacy, difficulty: null, preference, updated_at: '2026-12-09' })
const fact = (id: string, technique_id: string, attempts: number) => ({ session_id: id, body: '', original_body: '', revision: 1,
  events: [{ id, technique_id, context: 'opposition', outcome: 'success', relative_grade: 'equal', attempts, successes: 1 }] })
function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof', category: 'Soumissions' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof', category: 'Soumissions' }),
      tech({ id: 'p', name: 'Passage toreando', owner_id: 'prof', category: 'Passages' }), tech({ id: 'o', name: 'Omoplata', owner_id: 'prof' })],
    sessions: [session({ id: 's1', session_date: '2026-12-01', duration_min: 180 })],
    assessments: [assessment('k', 5), assessment('t', 4), assessment('p', 2), assessment('o', 3, 5)],
    sessionReports: [fact('s1', 'p', 4), fact('s2', 'o', 1)],
    practitionerProfiles: [{ belt: 'blue', strengths: [] }],
  }
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []),
  saveWeeklyHours: vi.fn(), saveDeclaredGrade: vi.fn(), saveProfileStrengths: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-09' }))

import Dashboard from '../Dashboard'

function renderDash() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => { localStorage.clear(); seed() })

describe('FCT-01 — panneaux du profil', () => {
  it('Entraînement, Techniques et Ma progression sont des zones cliquables vers leur section', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByRole('link', { name: /entraînement/i })).toHaveAttribute('href', '/journal')
    expect(within(box).getByRole('link', { name: /techniques/i })).toHaveAttribute('href', '/bagage')
    expect(within(box).getByRole('link', { name: /ma progression/i })).toHaveAttribute('href', '/progression')
  })
  it('le panneau Stripes est remplacé par Ma progression : heures et stripes restants', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    const tile = await within(box).findByTestId('stat-progression')
    expect(tile).toHaveTextContent('97 h')
    expect(tile).toHaveTextContent('2 stripes')
    expect(tile).toHaveTextContent(/vers prospect/i)
    expect(within(box).queryByText(/stripes esgrima/i)).toBeNull()
  })
  it('le grade déclaré reste affiché et modifiable', async () => {
    renderDash()
    expect(await screen.findByRole('combobox', { name: /grade jjb déclaré/i })).toHaveValue('blue')
  })
})

describe('FCT-01 — profil alimenté par les notes d’efficacité', () => {
  it('Mes forces : techniques notées 4 ou 5', async () => {
    renderDash()
    const forces = await screen.findByTestId('profile-forces')
    expect(forces).toHaveTextContent('Kimura · 5/5')
    expect(forces).toHaveTextContent('Triangle · 4/5')
    expect(forces).not.toHaveTextContent(/Omoplata|Passage/)
  })
  it('Techniques à renforcer : note 1 à 3 avec plus de trois tentatives, les autres en attente', async () => {
    renderDash()
    const list = await screen.findByTestId('profile-reinforcement')
    expect(list).toHaveTextContent('Passage toreando · 2/5 · 4 tentatives confirmées')
    expect(list).toHaveTextContent(/Omoplata.*1 tentative/)
    expect(list).toHaveTextContent(/plus de trois tentatives/i)
  })
  it('Mon style de combat : familles des techniques fortes', async () => {
    renderDash()
    const style = await screen.findByTestId('profile-style')
    expect(style).toHaveTextContent(/Soumissions · 2/)
    expect(style).toHaveTextContent(/notes d’efficacité/i)
  })
  it('sans note : états vides explicites, aucune force inventée', async () => {
    db.assessments = []
    renderDash()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/note une technique 4 ou 5/i)
    expect(screen.getByTestId('profile-style')).toHaveTextContent(/données insuffisantes/i)
  })
  it('notes indisponibles (API) : message sans fausse liste', async () => {
    const api = await import('../../lib/api')
    vi.spyOn(api, 'listRows').mockImplementation((k: string) => k === 'assessments' ? Promise.reject(new Error('API down')) : Promise.resolve((db[k] ?? []) as never))
    renderDash()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/notes indisponibles/i)
    vi.restoreAllMocks()
  })
})
