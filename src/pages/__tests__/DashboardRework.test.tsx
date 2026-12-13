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
    references: [
      { id: 'rk', name: 'Kimura depuis la garde fermée', aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: 'blanche', created_at: '', kind: 'technique', family: 'Soumissions' },
      { id: 'rt', name: 'Triangle depuis la garde fermée', aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: 'blanche', created_at: '', kind: 'technique', family: 'Soumissions' },
      { id: 'rd', name: 'La garde De La Riva', aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: 'bleue', created_at: '', kind: 'technique', family: 'Gardes' }],
    crossRefs: [{ id: 'x1', owner_id: 'u1', technique_id: 'k', reference_id: 'rk', relation: 'identique', note: null, created_at: '' },
      { id: 'x2', owner_id: 'prof', technique_id: 't', reference_id: 'rt', relation: 'identique', note: null, created_at: '' }],
  }
  ;(db.assessments as { technique_id: string; preference: number | null }[]).forEach((a) => { if (a.technique_id === 'k') a.preference = 5; if (a.technique_id === 't') a.preference = 1 })
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []),
  saveWeeklyHours: vi.fn(), saveDeclaredGrade: vi.fn(), saveProfileStrengths: vi.fn(), saveProgressSnapshot: vi.fn().mockResolvedValue(undefined), insertRow: vi.fn(), assessTechnique: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-09' }))

import Dashboard from '../Dashboard'
import BaggagePage from '../BaggagePage'
import ProfileDetailPage from '../ProfileDetailPage'
import ProgressionPage from '../ProgressionPage'
import { TrainingProfileCard } from '../../components/FighterJourney'
import { trainingProfile } from '../../lib/trainingProfile'

function renderWithTech() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /><BaggagePage /></MemoryRouter></SessionContext.Provider>)
}
function renderDash() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
/** Pré-UAT PO du 12/12 : « Mon profil détaillé » est conservé sur /profil-detaille ; l'onglet Progression ne porte que « Ma progression ». */
function renderDetail() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProfileDetailPage /></MemoryRouter></SessionContext.Provider>)
}
function renderProgression() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProgressionPage /></MemoryRouter></SessionContext.Provider>)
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
  it('le grade déclaré reste affiché et modifiable (Mon profil détaillé) et la ceinture est affichée sous le statut sur l’Accueil', async () => {
    renderDash()
    expect(await screen.findByTestId('profile-belt')).toHaveTextContent(/ceinture faixa azul/i)
    renderDetail()
    expect(await screen.findByRole('combobox', { name: /grade jjb déclaré/i })).toHaveValue('blue')
  })
})

describe('Profil alimenté automatiquement par l’Arsenal — déplacé dans Mon profil détaillé (pré-revue 12/12)', () => {
  it('Mes forces : badges (4/5 minimum sur les trois axes), techniques cliquables', async () => {
    renderDetail()
    const forces = await screen.findByTestId('profile-forces')
    expect(forces).toHaveTextContent(/5 badges/)
    expect(within(forces).getByRole('link', { name: 'Kimura' })).toHaveAttribute('href', '/capsule/k')
    expect(forces).not.toHaveTextContent(/Passage toreando|Omoplata/)
  })
  it('Techniques à renforcer : un axe sous 4/5, sans condition de tentatives', async () => {
    renderDetail()
    const list = await screen.findByTestId('profile-reinforcement')
    expect(list).toHaveTextContent('Passage toreando · efficacité 2/5')
    expect(within(list).getByRole('link', { name: 'Passage toreando' })).toHaveAttribute('href', '/capsule/p')
    expect(list).not.toHaveTextContent(/tentative/i)
  })
  it('techniques incomplètes signalées « à compléter » avec un lien vers l’Arsenal', async () => {
    renderDetail()
    const todo = await screen.findByTestId('profile-incomplete')
    expect(todo).toHaveTextContent(/1 technique à compléter/i)
    expect(within(todo).getByRole('link')).toHaveAttribute('href', '/bagage')
  })
  it('Mon style de combat : synthèse des techniques évaluées', async () => {
    renderDetail()
    const style = await screen.findByTestId('profile-style')
    expect(style).toHaveTextContent(/Soumissions · 4/)
    expect(style).toHaveTextContent(/à travailler : Passages · 1/i)
  })
  it('prochains badges : techniques à compléter, axes manquants nommés', async () => {
    renderProgression()
    const next = await screen.findByTestId('next-badges')
    expect(next).toHaveTextContent(/Omoplata · manque facilité, expérience/i)
  })
  it('sans note : états vides explicites, aucune force inventée', async () => {
    db.assessments = []
    renderDetail()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/note une technique 4\/5 minimum sur les trois axes/i)
    expect(screen.getByTestId('profile-style')).toHaveTextContent(/aucun badge pour l’instant/i)
  })
  it('KPI Techniques maîtrisées (pré-revue 12/12) : techniques de score ≥ 4 sur les trois critères, cohérent avec Mes points forts', async () => {
    renderWithTech()
    expect(await screen.findByTestId('stat-techniques')).toHaveTextContent('1')
    expect(screen.getByTestId('stat-techniques')).toHaveTextContent(/techniques maîtrisées/i)
    expect(screen.getByRole('button', { name: 'Mes points forts : 1' })).toBeInTheDocument()
  })
  it('notes en efficacité seule : le profil reconnaît les évaluations et dit ce qui manque pour un badge', async () => {
    db.assessments = [note('k', null, 5, null), note('t', null, 4, null), note('p', null, 2, null)]
    renderDetail()
    const forces = await screen.findByTestId('profile-forces')
    expect(forces).toHaveTextContent(/2 techniques déjà à 4\/5 ou plus/i)
    expect(forces).toHaveTextContent(/facilité.*expérience/i)
    expect(within(forces).getByRole('link', { name: 'Kimura' })).toHaveAttribute('href', '/capsule/k')
  })
  it('notes indisponibles (API) : message sans fausse liste', async () => {
    const api = await import('../../lib/api')
    vi.spyOn(api, 'listRows').mockImplementation((k: string) => k === 'assessments' ? Promise.reject(new Error('API down')) : Promise.resolve((db[k] ?? []) as never))
    renderDetail()
    expect(await screen.findByTestId('profile-forces')).toHaveTextContent(/notes indisponibles/i)
    vi.restoreAllMocks()
  })
})

describe('ESG-0068 / Fighter Journey — matrice, identité, profil d’entraînement, À toi de jouer, trajectoire', () => {
  function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + decodeURIComponent(l.search)}</p> }
  function renderRoutedTech() {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
    return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/']}><Routes>
      <Route path="/" element={<><Dashboard /><BaggagePage /></>} /><Route path="*" element={<Where />} /></Routes></MemoryRouter></SessionContext.Provider>)
  }
  it('ESG-0102 : Ma conquête technique remplace la matrice de l’Accueil ; radar à 8 axes dans le profil (correction UX PO du 12/12)', async () => {
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(screen.queryByRole('table', { name: /technical fighter matrix/i })).toBeNull()
    expect(within(screen.getByRole('region', { name: /mon profil de combattant/i })).getByRole('img', { name: /profil de combattant par famille/i })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: 'Soumissions : 2 sur 2 évaluées' })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: 'Gardes : 0 sur 1 évaluées' })).toBeInTheDocument()
  })
  it('ESG-0102 : le clic sur une famille ouvre sa liste complète sur l’Accueil, sans changer de page', async () => {
    renderRoutedTech()
    await userEvent.click(await screen.findByRole('button', { name: /^soumissions : /i }))
    const list = screen.getByRole('region', { name: 'Famille Soumissions' })
    expect(within(list).getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual(['Kimura', 'Triangle', 'Omoplata', 'Armlock', 'Clé de pied'])
    expect(screen.queryByTestId('where')).toBeNull()
  })
  it('identité : grade JJB déclaré, niveau technique estimé et statut ESGRIMA, distincts', async () => {
    renderDetail()
    const id = await screen.findByRole('list', { name: 'Identité du combattant' })
    expect(within(id).getByText('Grade JJB déclaré').closest('li')).toHaveTextContent(/faixa azul/i)
    expect(within(id).getByText('Niveau technique estimé').closest('li')).toHaveTextContent(/programme faixa azul en cours · 0\/1/i)
    expect(within(id).getByText('Statut ESGRIMA').closest('li')).toHaveTextContent(/contender/i)
  })
  it('À toi de jouer : retiré de l’affichage de l’Accueil (moteur de recommandations conservé)', async () => {
    renderWithTech()
    await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(screen.queryByRole('region', { name: /à toi de jouer/i })).toBeNull()
  })
  it('profil d’entraînement : profil, volume hebdomadaire et historique, données manquantes distinctes de zéro', () => {
    const { container } = render(<TrainingProfileCard profile={trainingProfile({ sessions: (db.sessions as never[]), me: 'u1', today: '2026-12-09' })} />)
    const box = within(container)
    expect(box.getByText(/régulier/i)).toBeInTheDocument()
    expect(box.getByText(/3 h par semaine/i)).toBeInTheDocument()
    expect(box.getAllByRole('listitem')).toHaveLength(8)
    expect(box.getAllByText('—').length).toBeGreaterThan(0)
  })
  it('trajectoire vers la prochaine ceinture : grade, prochaine ceinture, stripes, badges, restant, prochain objectif', async () => {
    renderProgression()
    const t = await screen.findByRole('list', { name: 'Trajectoire vers la prochaine ceinture' })
    for (const label of ['Grade actuel', 'Prochaine ceinture', 'Stripes acquises', 'Badges acquis', 'Compétences restant à maîtriser', 'Prochain objectif'])
      expect(within(t).getByText(label)).toBeInTheDocument()
    expect(within(t).getByText('Prochaine ceinture').closest('li')).toHaveTextContent(/faixa roxa/i)
    expect(within(t).getByText('Compétences restant à maîtriser').closest('li')).toHaveTextContent(/1 sur le programme faixa azul/i)
  })
})

describe('Note audio sur l’Accueil', () => {
  it('note audio accessible depuis l’Accueil', async () => {
    renderDash()
    expect(await screen.findByRole('link', { name: /note audio de séance/i })).toHaveAttribute('href', '/note-audio')
  })
})

describe('Correction UX PO du 12/12 — commentaire de progression dans Mon profil détaillé', () => {
  it('le commentaire complet est affiché dans Mon profil détaillé, pas sur l’Accueil', async () => {
    renderDetail()
    expect(await screen.findByTestId('profile-comment')).toHaveTextContent(/technique.* maîtrisée.* sur .* évaluée/i)
  })
})

