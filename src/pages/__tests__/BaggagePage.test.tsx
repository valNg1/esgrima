// ESG-0061 puis ESG-0068 (10/12) — Mes techniques : la Technical Fighter Matrix remplace le spider chart ; cellule cliquable
// (techniques évaluées, scores, non évaluées, couverture, axes de progression), familles et techniques à classer conservées.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const api = vi.hoisted(() => ({ assessTechnique: vi.fn(), updateRow: vi.fn(), insertRow: vi.fn() }))
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1', 'prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), ...api }))
import BaggagePage from '../BaggagePage'
import Dashboard from '../Dashboard'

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
  api.insertRow.mockReset().mockImplementation(async (k: string, row: Record<string, unknown>) => {
    const created = k === 'techniques' ? tech({ id: 'new-' + String(row.name), owner_id: 'u1', ...(row as object) }) : { id: 'cr-' + String(row.reference_id), owner_id: 'u1', note: null, created_at: '', ...row }
    db[k] = [...(db[k] ?? []), created]
    return created
  })
})

describe('Mes techniques — retour UAT PO du 12/12 (17h22) : composant partagé « Ma conquête technique »', () => {
  it('l’ancienne Technical Fighter Matrix a disparu ; Ma conquête technique la remplace, sans texte explicatif ni lien redondant vers le référentiel', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(screen.queryByRole('table', { name: /technical fighter matrix/i })).toBeNull()
    expect(screen.queryByText(/ta matrice technique/i)).toBeNull()
    expect(screen.queryByRole('link', { name: /consulter le référentiel/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /référentiel technique/i })).toBeNull()
    expect(within(box).getByRole('button', { name: /^Soumissions : \d sur 3 évaluées/ })).toBeInTheDocument()
    expect(within(box).getByRole('list', { name: /lecture des ceintures/i })).toBeInTheDocument()
  })
  it('huit familles, damiers individuels rangés par grade, couleurs de scoring, hors référentiel et compteurs', async () => {
    ;(db.assessments as unknown[]).push(note('p', 4, 4, 4, 4))
    renderPage()
    const box = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(within(box).getAllByRole('button', { name: /sur \d+ évaluées/ })).toHaveLength(8)
    expect(box.querySelectorAll('[data-belt]').length).toBeGreaterThan(0)
    expect(box.querySelectorAll('[data-color="vert"]').length).toBeGreaterThan(0)
    expect(box.querySelectorAll('[data-outside]').length).toBeGreaterThan(0)
    expect(within(box).getByRole('button', { name: /^Passages : 1 sur 1 évaluées, dont 1 hors référentiel/ })).toBeInTheDocument()
  })
  it('même composant et même source que l’Accueil : mêmes carrés et mêmes compteurs', async () => {
    const { unmount } = renderPage()
    const here = await screen.findByRole('region', { name: /ma conquête technique/i })
    const signature = (el: Element) => [...el.querySelectorAll('[data-color]')].map((e) => e.getAttribute('data-color') + (e.hasAttribute('data-outside') ? '*' : '')).join(',') + '|' + el.textContent
    const mine = signature(here)
    unmount()
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
    const home = await screen.findByRole('region', { name: /ma conquête technique/i })
    expect(signature(home)).toBe(mine)
  })
  it('évaluer une technique depuis l’onglet Techniques : la note est enregistrée et recalculée', async () => {
    renderPage('/bagage?famille=Soumissions')
    const panel = await screen.findByRole('region', { name: 'Famille Soumissions' })
    const row = within(panel).getByRole('listitem', { name: 'Triangle' })
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Facilité' })).getByRole('radio', { name: /^4 étoiles/ }))
    expect(api.assessTechnique).toHaveBeenCalledWith('t', 'ease', 4)
  })
  it('noter une fiche du référentiel non reliée crée ma technique, la relie, puis enregistre la note', async () => {
    renderPage('/bagage?famille=Soumissions')
    const panel = await screen.findByRole('region', { name: 'Famille Soumissions' })
    const row = within(panel).getByRole('listitem', { name: 'La guillotine' })
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^3 étoiles/ }))
    expect(api.insertRow).toHaveBeenCalledWith('techniques', expect.objectContaining({ name: 'La guillotine' }))
    expect(api.insertRow).toHaveBeenCalledWith('crossRefs', expect.objectContaining({ reference_id: 'rg', relation: 'identique' }))
    expect(api.assessTechnique).toHaveBeenCalledWith('new-La guillotine', 'efficacy', 3)
  })
  it('lien direct : ?famille= ouvre la famille dans Ma conquête technique, avec la moyenne du graphique', async () => {
    renderPage('/bagage?famille=Passages%20de%20garde')
    const panel = await screen.findByRole('region', { name: 'Famille Passages' })
    expect(within(panel).getByRole('listitem', { name: 'Passage São Paulo' })).toBeInTheDocument()
    expect(within(panel).getByTestId('family-radar-value')).toBeInTheDocument()
  })
  it('?famille=…&grade=… (anciens liens) ouvre la famille filtrée sur le grade', async () => {
    renderPage('/bagage?famille=Gardes&grade=bleue')
    const panel = await screen.findByRole('region', { name: 'Famille Gardes' })
    expect(within(panel).getByRole('combobox', { name: /ceinture/i })).toHaveValue('bleue')
  })
  it('arrivée directe sur une famille : les étoiles affichent les notes chargées après l’ouverture', async () => {
    const api2 = await import('../../lib/api')
    vi.spyOn(api2, 'listRows').mockImplementation((k: string) => new Promise((ok) => setTimeout(() => ok((db[k] ?? []) as never), k === 'assessments' ? 60 : 0)))
    renderPage('/bagage?famille=Soumissions')
    const panel = await screen.findByRole('region', { name: 'Famille Soumissions' })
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
})
