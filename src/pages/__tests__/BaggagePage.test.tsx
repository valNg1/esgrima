// ESG-0061 puis ESG-0068 (10/12) — Mes techniques : la Technical Fighter Matrix remplace le spider chart ; cellule cliquable
// (techniques évaluées, scores, non évaluées, couverture, axes de progression), familles et techniques à classer conservées.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const api = vi.hoisted(() => ({ assessTechnique: vi.fn(), updateRow: vi.fn() }))
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1', 'prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), ...api }))
import BaggagePage from '../BaggagePage'

const note = (technique_id: string, ease: number | null, efficacy: number | null, experience: number | null, preference: number | null = null) =>
  ({ user_id: 'u1', technique_id, ease, efficacy, experience, difficulty: null, preference, updated_at: 'x' })
const ref = (id: string, name: string, family: string, belt: string, kind = 'technique') =>
  ({ id, name, aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: 'Base JJB', source_url: null, belt_level: belt, created_at: '', kind, family, fundamental: true })
const link = (technique_id: string, reference_id: string) => ({ id: technique_id + reference_id, owner_id: 'u1', technique_id, reference_id, relation: 'identique', note: null, created_at: '' })
function renderPage(path = '/bagage', role: 'admin' | 'eleve' = 'admin') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><BaggagePage /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => {
  vi.restoreAllMocks()
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'u1', category: 'Soumissions' }), tech({ id: 't', name: 'Triangle', owner_id: 'u1', category: 'Soumissions' }),
      tech({ id: 'p', name: 'Passage São Paulo', owner_id: 'u1', category: 'Passages de garde' }), tech({ id: 'x', name: 'Tour du monde', owner_id: 'u1', category: 'Transitions' })],
    assessments: [note('k', 5, 5, 4, 4), note('t', null, 4, null, 2), note('p', null, 4, null)],
    experiences: [], sessions: [],
    references: [ref('rk', 'Kimura depuis la garde fermée', 'Soumissions', 'blanche'), ref('rt', 'Triangle depuis la garde fermée', 'Soumissions', 'blanche'),
      ref('rg', 'La guillotine', 'Soumissions', 'blanche'), ref('rdlr', 'La garde De La Riva', 'Gardes', 'bleue'), ref('pc', 'Les cadres', '', 'blanche', 'principe')],
    crossRefs: [link('k', 'rk'), link('t', 'rt')],
  }
  api.assessTechnique.mockReset().mockResolvedValue(undefined)
  api.updateRow.mockReset().mockImplementation(async (_k: string, id: string, patch: Record<string, unknown>) => ({ id, ...patch }))
})

describe('Mes techniques : Technical Fighter Matrix', () => {
  it('la matrice 8 familles × 5 grades remplace le spider chart, et rien d’autre', async () => {
    renderPage()
    expect(await screen.findByRole('table', { name: /technical fighter matrix/i })).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /profil de combattant/i })).toBeNull()
    expect(screen.getAllByRole('gridcell')).toHaveLength(40)
    for (const gone of [/premiers pas/i, /enseignées/i, /mes évaluations/i, /galerie/i]) expect(screen.queryByText(gone)).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
  })
  it('clic sur une cellule : score et couverture distincts, évaluées, non évaluées, axes de progression', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /^soumissions · blanche/i }))
    const panel = screen.getByRole('region', { name: 'Soumissions · Faixa Branca' })
    expect(within(panel).getByText('Score moyen 4,7/5 · point fort')).toBeInTheDocument()
    expect(within(panel).getByText('Couverture 1/3 techniques du référentiel')).toBeInTheDocument()
    const evaluated = within(panel).getByRole('list', { name: 'Techniques évaluées' })
    expect(within(evaluated).getByText(/kimura depuis la garde fermée/i).closest('li')).toHaveTextContent(/4,7\/5 · point fort/i)
    const todo = within(panel).getByRole('list', { name: 'Techniques non évaluées' })
    expect(within(todo).getByText(/triangle depuis la garde fermée/i).closest('li')).toHaveTextContent(/manque : facilité$/i)
    expect(within(todo).getByText(/la guillotine/i).closest('li')).toHaveTextContent(/aucune de tes techniques reliée/i)
    expect(within(panel).getByRole('list', { name: 'Mes techniques de la cellule' })).toBeInTheDocument()
  })
  it('les techniques de la cellule se notent sur 4 axes, préférence comprise, et la cellule se recalcule', async () => {
    renderPage('/bagage?famille=Soumissions&grade=blanche')
    const panel = await screen.findByRole('region', { name: 'Soumissions · Faixa Branca' })
    const row = within(within(panel).getByRole('list', { name: 'Mes techniques de la cellule' })).getByRole('listitem', { name: 'Triangle' })
    expect(within(row).getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(['Facilité', 'Efficacité', 'Expérience', 'Préférence'])
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoile/ }))
    expect(api.assessTechnique).toHaveBeenCalledWith('t', 'efficacy', 4)
    expect(await within(panel).findByText('Couverture 1/3 techniques du référentiel')).toBeInTheDocument()
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Préférence' })).getByRole('radio', { name: /^5 étoile/ }))
    expect(api.assessTechnique).toHaveBeenCalledWith('t', 'preference', 5)
  })
  it('liste les techniques hors référentiel avec un accès pour les relier', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /hors référentiel/i })
    expect(within(box).getByText('Passage São Paulo')).toBeInTheDocument()
    expect(within(box).getByRole('link', { name: /relier/i })).toHaveAttribute('href', '/correspondances')
  })
  it('lien direct depuis l’Accueil : ?famille= ouvre la famille', async () => {
    renderPage('/bagage?famille=Passages%20de%20garde')
    const panel = await screen.findByRole('region', { name: /passages de garde/i })
    expect(within(panel).getByRole('listitem', { name: 'Passage São Paulo' })).toBeInTheDocument()
  })
  it('arrivée directe sur une famille : les étoiles affichent les notes chargées après l’ouverture', async () => {
    const api2 = await import('../../lib/api')
    vi.spyOn(api2, 'listRows').mockImplementation((k: string) => new Promise((ok) => setTimeout(() => ok((db[k] ?? []) as never), k === 'assessments' ? 60 : 0)))
    renderPage('/bagage?famille=Soumissions')
    const panel = await screen.findByRole('region', { name: /soumissions/i })
    const row = within(panel).getByRole('listitem', { name: 'Kimura' })
    expect(within(within(row).getByRole('radiogroup', { name: 'Facilité' })).getByRole('radio', { name: /^5 étoiles/ })).toBeChecked()
    vi.restoreAllMocks()
  })
  it('Transitions et Drills : le combattant choisit la famille dans un menu', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /techniques à classer/i })
    await userEvent.selectOptions(within(box).getByRole('combobox', { name: /famille de « tour du monde »/i }), 'Renversements')
    expect(api.updateRow).toHaveBeenCalledWith('techniques', 'x', { category: 'Renversements' })
    expect(await screen.findByText(/« tour du monde » rangée dans renversements/i)).toBeInTheDocument()
  })
  it('échec : message et technique toujours à classer', async () => {
    api.updateRow.mockRejectedValueOnce(new Error('RLS'))
    renderPage()
    const box = await screen.findByRole('region', { name: /techniques à classer/i })
    await userEvent.selectOptions(within(box).getByRole('combobox', { name: /famille de « tour du monde »/i }), 'Renversements')
    expect(await within(box).findByRole('alert')).toHaveTextContent(/RLS/)
    expect(within(box).getByRole('combobox', { name: /famille de « tour du monde »/i })).toBeInTheDocument()
  })
  it('élève : une technique du staff se classe par le staff, sans menu', async () => {
    db.techniques = [tech({ id: 'x', name: 'Tour du monde', owner_id: 'prof', category: 'Transitions' })]
    renderPage('/bagage', 'eleve')
    const box = await screen.findByRole('region', { name: /techniques à classer/i })
    expect(within(box).queryByRole('combobox')).toBeNull()
    expect(box).toHaveTextContent(/ton professeur/i)
  })
  it('ESG-0062 : donne un accès direct au référentiel technique', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: /référentiel technique/i })).toHaveAttribute('href', '/referentiel')
  })
})
