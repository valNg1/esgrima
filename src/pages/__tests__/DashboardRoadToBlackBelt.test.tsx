// ESG-0102 — Accueil : Road to Black Belt, Ma conquête technique, À toi de jouer (ordre PO du 11/12/2026).
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + decodeURIComponent(l.search)}</p> }
import userEvent from '@testing-library/user-event'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const api = vi.hoisted(() => ({ insertRow: vi.fn(), assessTechnique: vi.fn(), saveProgressSnapshot: vi.fn() }))
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []),
  saveWeeklyHours: vi.fn(), saveDeclaredGrade: vi.fn(), saveProfileStrengths: vi.fn(), ...api }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-12' }))
import Dashboard from '../Dashboard'
import BaggagePage from '../BaggagePage'
import ProgressionPage from '../ProgressionPage'

const r = (id: string, name: string, family: string, belt: string) => ({ id, name, aliases: [], category: null, technique_type: null, position_start: null, description: null,
  source_label: 'Base JJB', source_url: null, belt_level: belt, created_at: '', kind: 'technique', family, evaluable: true, canonical_key: id })
const note = (technique_id: string, efficacy: number | null, ease: number | null, preference: number | null, experience: number | null = null, user_id = 'u1') =>
  ({ user_id, technique_id, ease, efficacy, experience, difficulty: null, preference, updated_at: '2026-12-10' })
const link = (technique_id: string, reference_id: string, owner_id = 'u1') => ({ id: technique_id + reference_id, owner_id, technique_id, reference_id, relation: 'identique', note: null, created_at: '' })

function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'u1', category: 'Soumissions' }), tech({ id: 't', name: 'Triangle', owner_id: 'u1', category: 'Soumissions' })],
    sessions: [session({ id: 's1', session_date: '2026-12-01', duration_min: 90 })],
    assessments: [note('k', 5, 5, 5, 5), note('t', 4, 4, 1, 4)],
    sessionReports: [], practitionerProfiles: [{ belt: 'white', strengths: [] }], progressSnapshots: [],
    references: [r('rk', 'Kimura depuis la garde fermée', 'Soumissions', 'blanche'), r('rt', 'Triangle depuis la garde fermée', 'Soumissions', 'blanche'),
      r('rd', 'La garde De La Riva', 'Gardes', 'bleue')],
    crossRefs: [link('k', 'rk'), link('t', 'rt')],
  }
}
function renderWithTech(member = { user_id: 'u1', role: 'admin' as const, display_name: 'Val' }) {
  const value: SessionState = { loading: false, userId: member.user_id, email: 'x', member, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /><BaggagePage /></MemoryRouter></SessionContext.Provider>)
}
function renderDash(member = { user_id: 'u1', role: 'admin' as const, display_name: 'Val' }) {
  const value: SessionState = { loading: false, userId: member.user_id, email: 'x', member, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
function renderProgression(member = { user_id: 'u1', role: 'admin' as const, display_name: 'Val' }) {
  const value: SessionState = { loading: false, userId: member.user_id, email: 'x', member, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProgressionPage /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => {
  localStorage.clear(); seed()
  api.saveProgressSnapshot.mockReset().mockResolvedValue(undefined)
  api.assessTechnique.mockReset().mockResolvedValue(undefined)
  api.insertRow.mockReset().mockImplementation(async (k: string, row: Record<string, unknown>) => k === 'techniques'
    ? { ...tech({ id: 'new', name: String(row.name), owner_id: 'u1' }), ...row, id: 'new' } : { id: 'cr-new', owner_id: 'u1', note: null, created_at: '', ...row })
})

describe('ESG-0102 — Road to Black Belt sur l’Accueil', () => {
  it('score sur 100, paliers des ceintures, pas une certification, prochain objectif, grade déclaré indépendant', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /road to black belt/i })
    expect(within(box).getByLabelText('Score 20,0 sur 100')).toBeInTheDocument()
    expect(within(box).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20')
    expect(box).toHaveTextContent(/ne constitue pas une certification officielle/i)
    expect(within(box).getByRole('list', { name: 'Paliers' })).toHaveTextContent(/branca.*0.*azul.*20.*roxa.*45.*marrom.*75.*preta.*100/i)
    expect(within(box).getByRole('list', { name: 'Techniques de l’objectif' })).toHaveTextContent(/la garde de la riva · à évaluer/i)
    expect(box).toHaveTextContent(/aucune technique de ceinture noire dans le référentiel/i)
    expect(screen.getByTestId('profile-belt')).toHaveTextContent(/ceinture faixa branca/i)
  })
  it('évolution mensuelle réelle : instantané du mois enregistré, jamais d’historique inventé', async () => {
    db.progressSnapshots = [{ month: '2026-11-01', score: 12.5 }]
    renderDash()
    await waitFor(() => expect(api.saveProgressSnapshot).toHaveBeenCalledWith('2026-12-01', 20, 'bleue'))
    const evo = await screen.findByRole('list', { name: 'Évolution mensuelle' })
    expect(within(evo).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['nov. 202612,5', 'déc. 202620,0'])
  })
  it('n’enregistre pas de nouvel instantané si le score du mois est inchangé', async () => {
    db.progressSnapshots = [{ month: '2026-12-01', score: 20 }]
    renderDash()
    await screen.findByRole('region', { name: /road to black belt/i })
    await new Promise((ok) => setTimeout(ok, 30))
    expect(api.saveProgressSnapshot).not.toHaveBeenCalled()
  })
  it('débutant sans évaluation : score 0, aucun point faible, aucune recommandation inventée', async () => {
    db.assessments = []
    renderDash()
    const box = await screen.findByRole('region', { name: /road to black belt/i })
    expect(within(box).getByLabelText('Score 0,0 sur 100')).toBeInTheDocument()
    expect(box).not.toHaveTextContent(/point faible/i)
    expect(screen.queryByRole('region', { name: /à toi de jouer/i })).toBeNull()
  })
})

describe('ESG-0102 — Ma conquête technique', () => {
  it('écartée de l’arsenal identifiée distinctement ; arsenal personnel', async () => {
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(box.querySelectorAll('[data-ecartee]')).toHaveLength(1)
    expect(within(box).getByRole('button', { name: 'Mes points forts : 1' })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: 'Techniques écartées : 1' })).toBeInTheDocument()
  })
  it('filtres ceinture, état, préférence dans la liste de famille', async () => {
    renderWithTech()
    await userEvent.click(await screen.findByRole('button', { name: /^soumissions : /i }))
    const fam = screen.getByRole('region', { name: 'Famille Soumissions' })
    await userEvent.selectOptions(within(fam).getByRole('combobox', { name: /préférence/i }), 'faibles')
    expect(within(fam).getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual(['Triangle'])
    await userEvent.selectOptions(within(fam).getByRole('combobox', { name: /ceinture/i }), 'bleue')
    expect(within(fam).getByText(/aucune technique pour ces filtres/i)).toBeInTheDocument()
  })
  it('notation directe d’une technique non reliée : création, persistance, recalcul immédiat des indicateurs', async () => {
    renderWithTech()
    const rtbb = await screen.findByRole('region', { name: /road to black belt/i })
    await userEvent.click(screen.getByRole('button', { name: 'Gardes : 0 sur 1 évaluées' }))
    const fam = screen.getByRole('region', { name: 'Famille Gardes' })
    const row = within(fam).getByRole('listitem', { name: 'La garde De La Riva' })
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoile/ }))
    expect(api.insertRow).toHaveBeenNthCalledWith(1, 'techniques', expect.objectContaining({ name: 'La garde De La Riva', category: 'Gardes' }))
    expect(api.insertRow).toHaveBeenNthCalledWith(2, 'crossRefs', { technique_id: 'new', reference_id: 'rd', relation: 'identique' })
    expect(api.assessTechnique).toHaveBeenCalledWith('new', 'efficacy', 4)
    const row2 = await within(screen.getByRole('region', { name: 'Famille Gardes' })).findByRole('listitem', { name: 'La garde De La Riva' })
    await userEvent.click(within(within(row2).getByRole('radiogroup', { name: 'Facilité' })).getByRole('radio', { name: /^4 étoile/ }))
    expect(api.assessTechnique).toHaveBeenCalledWith('new', 'ease', 4)
    await userEvent.click(within(within(row2).getByRole('radiogroup', { name: 'Préférence' })).getByRole('radio', { name: /^5 étoile/ }))
    expect(await screen.findByRole('button', { name: 'Gardes : 1 sur 1 évaluées' })).toBeInTheDocument()
    expect(api.insertRow).toHaveBeenCalledTimes(2)
    expect(rtbb).toBeInTheDocument()
  })
})

describe('ESG-0102 — non-régression', () => {
  it('badges et stripes inchangés, aucun point Road to Black Belt pour les badges, aucun XP', async () => {
    const home = renderDash()
    expect(await screen.findByLabelText('Score 20,0 sur 100')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/\bXP\b/)
    home.unmount()
    renderProgression()
    const t = await screen.findByRole('list', { name: 'Trajectoire vers la prochaine ceinture' })
    expect(within(t).getByText('Badges acquis').closest('li')).toHaveTextContent('2')
    expect(within(t).getByText('Stripes acquises').closest('li')).toHaveTextContent('0')
    expect(document.body.textContent).not.toMatch(/\bXP\b/)
  })
  it('compte lié : les notes du pratiquant (clé du compte principal) comptent, sans filtre sur l’identifiant du compte', async () => {
    db.assessments = [note('k', 5, 5, 5, 5, 'compte-principal'), note('t', 4, 4, 1, 4, 'compte-principal')]
    renderDash()
    expect(await screen.findByLabelText('Score 20,0 sur 100')).toBeInTheDocument()
  })
})

describe('ESG-0102 v2 — pré-revue PO du 12/12/2026', () => {
  it('profil épuré : visuel, nom, statut, ceinture, 3 KPI, radar à la place du commentaire (correction UX PO du 12/12)', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/journal', '/bagage', '/progression', '/profil-detaille'])
    expect(screen.getByTestId('stat-techniques')).toHaveTextContent('1')
    expect(screen.queryByTestId('profile-comment')).toBeNull()
    const radar = await within(box).findByRole('img', { name: /profil de combattant par famille/i })
    expect(radar).toHaveAccessibleName(/soumissions 4 sur 5/i)
    expect(radar).toHaveAccessibleName(/gardes non évaluée/i)
    expect(screen.queryByTestId('profile-radar-facts')).toBeNull()
    expect(screen.queryByText(/technique.* à potentiel/i)).toBeNull()
    expect(screen.queryByText(/rythme/i)).toBeNull()
    expect(screen.queryByRole('list', { name: 'Identité du combattant' })).toBeNull()
    expect(screen.queryByTestId('profile-forces')).toBeNull()
  })
  it('Road to Black Belt compact : titre, score, frise ; détails dans un second niveau', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /road to black belt/i })
    const details = box.querySelector('details')!
    expect(details.open).toBe(false)
    expect(within(details).getByText('Voir le détail')).toBeInTheDocument()
    expect(details).toHaveTextContent(/prochain palier à valider/i)
    expect(within(box).getByRole('progressbar')).toBeInTheDocument()
  })
  it('catégories cliquables : liste filtrée avec les notes et l’accès à la fiche', async () => {
    renderWithTech()
    await userEvent.click(await screen.findByRole('button', { name: 'Mes points forts : 1' }))
    const list = screen.getByRole('region', { name: 'Mes points forts' })
    const item = within(list).getByRole('listitem', { name: 'Kimura' })
    expect(item).toHaveTextContent('Efficacité 5 · Facilité 5 · Préférence 5 · 5,0/5')
    expect(within(item).getByRole('link', { name: 'Fiche' })).toHaveAttribute('href', '/capsule/k')
    await userEvent.click(screen.getByRole('button', { name: 'Techniques écartées : 1' }))
    expect(within(screen.getByRole('region', { name: 'Techniques écartées' })).getByRole('listitem', { name: 'Triangle' })).toBeInTheDocument()
  })
  it('cohérence : KPI Techniques maîtrisées = Mes points forts, techniques non reliées au référentiel comprises', async () => {
    db.techniques.push(tech({ id: 'p', name: 'Passage', owner_id: 'u1', category: 'Passages de garde' }))
    db.assessments.push(note('p', 4, 4, 4, 4))
    renderWithTech()
    expect(await screen.findByTestId('stat-techniques')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: 'Mes points forts : 2' })).toBeInTheDocument()
  })
  it('seuils PO partout : moyenne exacte 3 = potentiel, carré orange', async () => {
    db.assessments = [note('k', 3, 3, 3, 3), note('t', 4, 4, 1, 4)]
    renderWithTech()
    expect(await screen.findByRole('button', { name: 'Mon potentiel : 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes points faibles : 0' })).toBeInTheDocument()
    const box = screen.getByRole('region', { name: /ma conquête technique/i })
    expect(box.querySelectorAll('[data-color="orange"]').length).toBeGreaterThanOrEqual(1)
  })
})

describe('ESG-0102 v3 — option A validée par le DT (12/12/2026)', () => {
  it('score acquis et paliers validés distingués sur la frise', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /road to black belt/i })
    expect(within(box).getByLabelText('Score 20,0 sur 100')).toBeInTheDocument()
    expect(box.querySelectorAll('[data-validated]')).toHaveLength(1)
    expect(within(box).getByRole('list', { name: 'Paliers' })).toHaveTextContent(/azul20 · palier validé/i)
    expect(box).toHaveTextContent(/score acquis sur tous les grades/i)
  })
  it('acquis avancés valorisés même sans palier validé (aucun saut de palier)', async () => {
    db.references.push(r('rv', 'Le berimbolo', 'Gardes', 'violette'))
    db.techniques.push(tech({ id: 'b', name: 'Berimbolo', owner_id: 'u1', category: 'Gardes' }))
    db.crossRefs.push(link('b', 'rv'))
    db.assessments = [note('b', 5, 5, 5, 5)]
    renderDash()
    const box = await screen.findByRole('region', { name: /road to black belt/i })
    expect(within(box).getByLabelText('Score 30,0 sur 100')).toBeInTheDocument()
    expect(box.querySelectorAll('[data-validated]')).toHaveLength(0)
    expect(box).toHaveTextContent(/aucun palier validé/i)
  })
})

describe('Correction UX PO du 12/12 — radar à 8 axes', () => {
  it('axes cliquables : ouvrent la famille dans l’onglet Techniques (Ma conquête technique), avec la même valeur que le graphique', async () => {
    const { container } = render(<SessionContext.Provider value={{ loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }}>
      <MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<Dashboard />} /><Route path="/bagage" element={<><Where /><BaggagePage /></>} /></Routes></MemoryRouter></SessionContext.Provider>)
    await userEvent.click(await within(container).findByRole('button', { name: /^soumissions · 4 sur 5/i }))
    expect(await screen.findByTestId('where')).toHaveTextContent('/bagage?famille=Soumissions')
    const panel = await screen.findByRole('region', { name: 'Famille Soumissions' })
    expect(within(panel).getByTestId('family-radar-value')).toHaveTextContent('4 / 5')
  })
})


describe('Contrôle UAT PO du 12/12 — cohérence de Ma conquête technique', () => {
  it('une technique notée non rattachée au référentiel apparaît dans sa famille (contour pointillé) et dans la liste', async () => {
    db.techniques.push(tech({ id: 'lean', name: 'Lean arm', owner_id: 'u1', category: 'Gardes' }))
    db.assessments.push(note('lean', 3, 3, 3, 2))
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    const gardes = within(box).getByRole('button', { name: 'Gardes : 1 sur 2 évaluées, dont 1 hors référentiel' })
    expect(box.querySelectorAll('[data-outside][data-color="orange"]')).toHaveLength(1)
    await userEvent.click(gardes)
    expect(within(screen.getByRole('region', { name: 'Famille Gardes' })).getByRole('listitem', { name: 'Lean arm' })).toHaveTextContent(/hors référentiel/i)
  })
  it('techniques écartées hachurées quelle que soit leur note ; seuil 3 exact en orange', async () => {
    db.assessments = [note('k', 3, 3, 3, 3), note('t', 4, 4, 1, 4)]
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(box.querySelectorAll('[data-ecartee][data-color="hachure"]')).toHaveLength(1)
    expect(box.querySelectorAll('[data-color="orange"]')).toHaveLength(1)
    expect(box.querySelectorAll('[data-color="rouge"]')).toHaveLength(0)
  })
  it('cohérence profil / radar / conquête / arsenal : mêmes effectifs par catégorie', async () => {
    db.techniques.push(tech({ id: 'lean', name: 'Lean arm', owner_id: 'u1', category: 'Gardes' }), tech({ id: 'pas', name: 'Passage', owner_id: 'u1', category: 'Passages de garde' }))
    db.assessments.push(note('lean', 3, 3, 3, 2), note('pas', 2, 2, 3, 2))
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    const count = (c: string) => box.querySelectorAll(`button [data-color="${c}"]`).length
    expect(screen.getByTestId('stat-techniques')).toHaveTextContent(String(count('vert')))
    expect(within(box).getByRole('button', { name: `Mes points forts : ${count('vert')}` })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: `Mon potentiel : ${count('orange')}` })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: `Mes points faibles : ${count('rouge')}` })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: `Techniques écartées : ${count('hachure')}` })).toBeInTheDocument()
  })
})

describe('Retour PO du 22/12 — 9e axe Relâchement sur l’Accueil', () => {
  it('sans séance notée : « non évaluée », jamais zéro', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(await within(box).findByRole('button', { name: /relâchement · non évaluée/i })).toBeInTheDocument()
  })
  it('moyenne des séances notées du pratiquant, les notes des autres sont ignorées', async () => {
    db.sessions = [
      session({ id: 'a', session_date: '2026-12-01', relaxation: 2 } as never), session({ id: 'b', session_date: '2026-12-02', relaxation: 4 } as never),
      session({ id: 'c', session_date: '2026-12-03', relaxation: 5, owner_id: 'u2' } as never),
    ]
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(await within(box).findByRole('button', { name: /relâchement · 3 sur 5/i })).toBeInTheDocument()
  })
  it('toucher l’axe ouvre l’enregistrement d’une séance', async () => {
    const member = { user_id: 'u1', role: 'admin' as const, display_name: 'Val' }
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /><Where /></MemoryRouter></SessionContext.Provider>)
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    await userEvent.click(await within(box).findByRole('button', { name: /relâchement/i }))
    expect(screen.getByTestId('where')).toHaveTextContent('/journal?nouvelle=1')
  })
})

describe('Arbitrages UAT PO du 12/12 (12:25)', () => {
  it('radar : seconde courbe blanche pointillée = cible pédagogique ESGRIMA, notes inchangées', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    const radar = await within(box).findByRole('img', { name: /profil de combattant par famille/i })
    expect(radar).toHaveAccessibleName(/cible pédagogique esgrima.*défenses 4,5 sur 5/i)
    const target = radar.querySelector('[data-target]')!
    expect(target.getAttribute('points')!.trim().split(' ')).toHaveLength(9)
    expect(radar).toHaveAccessibleName(/relâchement 4 sur 5/i)
    expect(target.getAttribute('stroke-dasharray')).toBeTruthy()
    expect(within(box).getByText(/cible pédagogique esgrima, non officielle/i)).toBeInTheDocument()
    expect(api.assessTechnique).not.toHaveBeenCalled()
  })
  it('priorités d’entraînement : section supprimée de l’affichage (fonction de calcul conservée dans la bibliothèque)', async () => {
    renderWithTech()
    await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(screen.queryByRole('list', { name: /priorités d’entraînement/i })).toBeNull()
    expect(screen.queryByText(/priorités d’entraînement/i)).toBeNull()
  })
  it('conquête : barre de lecture des 5 ceintures cohérente avec les carrés, hors référentiel sans grade', async () => {
    db.techniques.push(tech({ id: 'lean', name: 'Lean arm', owner_id: 'u1', category: 'Gardes' }))
    db.assessments.push(note('lean', 4, 4, 4))
    renderWithTech()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    const bar = within(box).getByRole('list', { name: /lecture des ceintures/i })
    expect(within(bar).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Blanche 2/2', 'Bleue 0/1', 'Violette 0/0', 'Marron 0/0', 'Noire 0/0', 'Hors référentiel 1 · sans grade'])
    expect(box.querySelectorAll('[data-belt="blanche"]')).toHaveLength(2)
    expect(box.querySelectorAll('[data-belt="bleue"]')).toHaveLength(1)
    expect(box.querySelector('[data-outside]')!.hasAttribute('data-belt')).toBe(false)
  })
  it('stripes : acquises distinguées des stripes à acquérir', async () => {
    const home = renderDash()
    expect(await screen.findByTestId('stat-progression')).toHaveTextContent(/0 stripe acquise · 2 à acquérir/)
    home.unmount()
    renderProgression()
    expect(await screen.findByRole('region', { name: /ma progression/i })).toHaveTextContent(/Prospect \(100 h et 2 stripes\).*0 stripe acquise · 2 à acquérir/)
  })
})
