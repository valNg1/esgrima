// RW-0001 (FCT-01) + arbitrage DT/PO du 09/12 : profil alimenté automatiquement par l'Arsenal (trois axes),
// badges et stripes sans condition d'opposition, techniques du profil cliquables.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const note = (technique_id: string, ease: number | null, efficacy: number | null, experience: number | null) =>
  ({ user_id: 'u1', technique_id, ease, efficacy, experience, difficulty: null, preference: null, updated_at: '2026-12-09' })
function seed() {
  db = {
    techniques: [
      tech({ id: 'k', name: 'Kimura', owner_id: 'prof', category: 'Soumissions' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof', category: 'Soumissions' }),
      tech({ id: 'p', name: 'Passage toreando', owner_id: 'prof', category: 'Passages' }), tech({ id: 'o', name: 'Omoplata', owner_id: 'prof', category: 'Soumissions' }),
      tech({ id: 'b', name: 'Berimbolo', owner_id: 'prof', category: 'Gardes' }), tech({ id: 'a', name: 'Armlock', owner_id: 'prof', category: 'Soumissions' }),
      tech({ id: 'c', name: 'Clé de pied', owner_id: 'prof', category: 'Soumissions' })],
    sessions: [session({ id: 's1', session_date: '2026-12-01', duration_min: 180 })],
    assessments: [note('k', 5, 5, 5), note('t', 4, 4, 4), note('b', 4, 5, 4), note('a', 5, 4, 4), note('c', 4, 4, 5),
      note('p', 4, 2, 4), note('o', null, 4, null)],
    sessionReports: [],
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
    expect(within(box).getByRole('link', { name: /^techniques/i })).toHaveAttribute('href', '/bagage')
    expect(within(box).getByRole('link', { name: /ma progression/i })).toHaveAttribute('href', '/progression')
  })
  it('Ma progression : stripes issues des badges de l’Arsenal (5 badges = 1 stripe)', async () => {
    renderDash()
    const tile = await screen.findByTestId('stat-progression')
    expect(tile).toHaveTextContent('97 h')
    expect(tile).toHaveTextContent('1 stripe')
    expect(tile).toHaveTextContent(/vers prospect/i)
  })
  it('le grade déclaré reste affiché et modifiable', async () => {
    renderDash()
    expect(await screen.findByRole('combobox', { name: /grade jjb déclaré/i })).toHaveValue('blue')
  })
})

describe('Profil alimenté automatiquement par l’Arsenal', () => {
  it('Mes forces : badges (4/5 minimum sur les trois axes), techniques cliquables', async () => {
    renderDash()
    const forces = await screen.findByTestId('profile-forces')
    expect(forces).toHaveTextContent(/5 badges/)
    expect(within(forces).getByRole('link', { name: 'Kimura' })).toHaveAttribute('href', '/capsule/k')
    expect(forces).not.toHaveTextContent(/Passage toreando|Omoplata/)
  })
  it('Techniques à renforcer : un axe sous 4/5, sans condition de tentatives', async () => {
    renderDash()
    const list = await screen.findByTestId('profile-reinforcement')
    expect(list).toHaveTextContent('Passage toreando · efficacité 2/5')
    expect(within(list).getByRole('link', { name: 'Passage toreando' })).toHaveAttribute('href', '/capsule/p')
    expect(list).not.toHaveTextContent(/tentative/i)
  })
  it('techniques incomplètes signalées « à compléter » avec un lien vers l’Arsenal', async () => {
    renderDash()
    const todo = await screen.findByTestId('profile-incomplete')
    expect(todo).toHaveTextContent(/1 technique à compléter/i)
    expect(within(todo).getByRole('link')).toHaveAttribute('href', '/bagage')
  })
  it('Mon style de combat : synthèse des techniques évaluées', async () => {
    renderDash()
    const style = await screen.findByTestId('profile-style')
    expect(style).toHaveTextContent(/Soumissions · 4/)
    expect(style).toHaveTextContent(/à travailler : Passages · 1/i)
  })
  it('prochains badges : techniques à compléter, axes manquants nommés', async () => {
    renderDash()
    const next = await screen.findByTestId('next-badges')
    expect(next).toHaveTextContent(/Omoplata · manque facilité, expérience/i)
  })
  it('sans note : états vides explicites, aucune force inventée', async () => {
    db.assessments = []
    renderDash()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/note une technique 4\/5 minimum sur les trois axes/i)
    expect(screen.getByTestId('profile-style')).toHaveTextContent(/données insuffisantes/i)
    expect(screen.getByTestId('stat-progression')).toHaveTextContent('2 stripes')
  })
  it('le panneau Techniques compte les techniques évaluées dans l’Arsenal', async () => {
    renderDash()
    expect(await screen.findByTestId('stat-techniques')).toHaveTextContent('7')
    expect(screen.getByTestId('stat-techniques')).toHaveTextContent(/techniques évaluées/i)
  })
  it('notes en efficacité seule : le profil reconnaît les évaluations et dit ce qui manque pour un badge', async () => {
    db.assessments = [note('k', null, 5, null), note('t', null, 4, null), note('p', null, 2, null)]
    renderDash()
    const forces = await screen.findByTestId('profile-forces')
    expect(forces).toHaveTextContent(/2 techniques déjà à 4\/5 ou plus/i)
    expect(forces).toHaveTextContent(/facilité.*expérience/i)
    expect(within(forces).getByRole('link', { name: 'Kimura' })).toHaveAttribute('href', '/capsule/k')
    expect(screen.getByTestId('stat-techniques')).toHaveTextContent('3')
  })
  it('notes indisponibles (API) : message sans fausse liste', async () => {
    const api = await import('../../lib/api')
    vi.spyOn(api, 'listRows').mockImplementation((k: string) => k === 'assessments' ? Promise.reject(new Error('API down')) : Promise.resolve((db[k] ?? []) as never))
    renderDash()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/notes indisponibles/i)
    vi.restoreAllMocks()
  })
})

describe('ESG-0061 — spider chart et note audio sur l’Accueil', () => {
  function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + decodeURIComponent(l.search)}</p> }
  function renderRouted() {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
    return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/']}><Routes>
      <Route path="/" element={<Dashboard />} /><Route path="*" element={<Where />} /></Routes></MemoryRouter></SessionContext.Provider>)
  }
  it('le profil de combattant affiche le spider chart des familles', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(await within(box).findByRole('img', { name: /profil de combattant par famille/i })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: /soumissions · 4,3 sur 5/i })).toBeInTheDocument()
  })
  it('clic sur un axe : ouvre la famille dans Mes techniques', async () => {
    renderRouted()
    await userEvent.click(await screen.findByRole('button', { name: /soumissions · /i }))
    expect(await screen.findByTestId('where')).toHaveTextContent('/bagage?famille=Soumissions')
  })
  it('note audio accessible depuis l’Accueil', async () => {
    renderDash()
    expect(await screen.findByRole('link', { name: /note audio de séance/i })).toHaveAttribute('href', '/note-audio')
  })
})
