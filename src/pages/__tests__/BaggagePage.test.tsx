// ESG-0061 (10/12) — Techniques simplifié à la demande du PO : spider chart par famille, techniques de la famille
// notées sur les trois axes, techniques à classer. Tout le reste est retiré.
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

const note = (technique_id: string, ease: number | null, efficacy: number | null, experience: number | null) =>
  ({ user_id: 'u1', technique_id, ease, efficacy, experience, difficulty: null, preference: null, updated_at: 'x' })
function renderPage(path = '/bagage', role: 'admin' | 'eleve' = 'admin') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><BaggagePage /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => {
  vi.restoreAllMocks()
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'u1', category: 'Soumissions' }), tech({ id: 't', name: 'Triangle', owner_id: 'u1', category: 'Soumissions' }),
      tech({ id: 'p', name: 'Passage São Paulo', owner_id: 'u1', category: 'Passages de garde' }), tech({ id: 'x', name: 'Tour du monde', owner_id: 'u1', category: 'Transitions' })],
    assessments: [note('k', 5, 5, 4), note('t', 3, 4, null), note('p', null, 4, null)],
    experiences: [], sessions: [],
  }
  api.assessTechnique.mockReset().mockResolvedValue(undefined)
  api.updateRow.mockReset().mockImplementation(async (_k: string, id: string, patch: Record<string, unknown>) => ({ id, ...patch }))
})

describe('Techniques : uniquement le profil par famille', () => {
  it('spider chart des huit familles, et rien d’autre', async () => {
    renderPage()
    expect(await screen.findByRole('img', { name: /profil de combattant/i })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: / sur 5|non évaluée/i })).toHaveLength(8)
    for (const gone of [/premiers pas/i, /enseignées/i, /pratiquées en séance/i, /mes évaluations/i, /galerie/i, /couverture du référentiel/i])
      expect(screen.queryByText(gone)).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
  })
  it('clic sur un axe : techniques de la famille, une ligne chacune, notées sur les trois axes', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /soumissions · 4,1 sur 5/i }))
    const panel = screen.getByRole('region', { name: /soumissions/i })
    const rows = within(panel).getAllByRole('listitem')
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(['Kimura', 'Triangle'])
    expect(within(rows[0]).getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(['Facilité', 'Efficacité', 'Expérience'])
    expect(within(rows[0]).getByRole('link', { name: 'Kimura' })).toHaveAttribute('href', '/capsule/k')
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
  it('une note modifiée met à jour l’axe du spider chart', async () => {
    renderPage('/bagage?famille=Passages%20de%20garde')
    const row = within(await screen.findByRole('region', { name: /passages de garde/i })).getByRole('listitem', { name: 'Passage São Paulo' })
    await userEvent.click(within(within(row).getByRole('radiogroup', { name: 'Facilité' })).getByRole('radio', { name: /^2 étoiles/ }))
    expect(await screen.findByRole('button', { name: /passages de garde · 3 sur 5/i })).toBeInTheDocument()
    expect(api.assessTechnique).toHaveBeenCalledWith('p', 'ease', 2)
  })
})

describe('techniques à classer', () => {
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
