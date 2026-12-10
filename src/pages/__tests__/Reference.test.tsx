// ESG-0062 / ESG-0063 — Référentiel consultable et filtrable, classifications inconnues explicites, import et arbitrages réservés au staff.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import type { ReferenceTechnique } from '../../types'

let db: Record<string, unknown[]> = {}
const api = vi.hoisted(() => ({ importReference: vi.fn(), updateRow: vi.fn(), insertRow: vi.fn(), deleteRow: vi.fn() }))
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve(db[k] ?? []), ...api }))
import Reference from '../Reference'

const ref = (o: Partial<ReferenceTechnique>): ReferenceTechnique => ({
  id: o.id ?? o.name ?? 'x', name: 'x', aliases: [], category: null, technique_type: null, position_start: null, description: null,
  source_label: null, source_url: null, belt_level: null, created_at: '', canonical_key: null, kind: 'technique', family: null,
  family_status: null, position_end: null, gi: null, fundamental: null, pedagogical_step: null, source_family: null, ...o,
})

function renderPage(role: 'admin' | 'eleve' = 'admin') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Reference /></MemoryRouter></SessionContext.Provider>)
}

beforeEach(() => {
  db = {
    references: [
      ref({ id: 'k1', name: 'Kimura depuis la garde fermée', family: 'Soumissions', family_status: 'source', belt_level: 'blanche', pedagogical_step: 4, position_start: 'Garde fermée', canonical_key: 'basejjb:techniques/kimura-garde-fermee', source_family: 'Soumissions', source_label: 'Base JJB', source_url: 'https://basejjb.fr/techniques/kimura-garde-fermee/', description: 'Clé d\'épaule.' }),
      ref({ id: 'c1', name: 'Les cadres (frames)', kind: 'principe', belt_level: 'blanche', pedagogical_step: 1, position_start: 'Contrôle latéral', canonical_key: 'basejjb:principes/cadres', source_family: 'Fondamentaux', source_label: 'Base JJB', source_url: 'https://basejjb.fr/principes/cadres/' }),
      ref({ id: 'h1', name: 'Kimura', family: null, category: 'Soumissions', related_ids: ['k1'] }),
      ref({ id: 'h2', name: 'Knee Shield', aliases: ['Z-Guard'] }),
    ],
    crossRefs: [],
    referenceReviews: [{ id: 'r1', canonical_key: 'basejjb:techniques/kimura-garde-fermee', reference_id: 'k1', candidate_ids: ['h1'], reason: 'Fiche historique « Kimura » générique.', proposed_status: 'meme_technique', proposal: 'Même clé d\'épaule ; la fiche source précise la position.', status: 'a_arbitrer', resolved_by: null, resolved_at: null, created_at: '' }],
  }
  api.importReference.mockReset().mockResolvedValue({ inserted: 0, linked: 0, updated: 0, unchanged: 165, new_reviews: 0, total: 177, open_reviews: 1 })
  api.updateRow.mockReset().mockImplementation(async (_k: string, id: string, patch: Record<string, unknown>) => ({ id, ...patch }))
})

describe('Référentiel technique', () => {
  it('résume le corpus : techniques, principes et origine', async () => {
    renderPage()
    expect(await screen.findByText(/4 fiches · 3 techniques évaluables · 1 principe pédagogique \(non évalué\) · 2 issues de Base JJB/i)).toBeInTheDocument()
  })
  it('affiche chaque fiche avec ses classifications, inconnues comprises', async () => {
    renderPage()
    const card = await screen.findByRole('article', { name: 'Knee Shield' })
    for (const t of ['Famille inconnue', 'Grade inconnu', 'Départ inconnu → arrivée inconnue', 'Gi/No-Gi inconnu', 'Fondamental ou complémentaire : inconnu'])
      expect(within(card).getByText(t)).toBeInTheDocument()
    const kimura = screen.getByRole('article', { name: 'Kimura depuis la garde fermée' })
    expect(within(kimura).getByText('Blanche · étape 4')).toBeInTheDocument()
    expect(within(kimura).getByRole('link', { name: /base jjb/i })).toHaveAttribute('href', 'https://basejjb.fr/techniques/kimura-garde-fermee/')
    expect(within(screen.getByRole('article', { name: 'Les cadres (frames)' })).getByText('Principe pédagogique · non évaluable')).toBeInTheDocument()
  })
  it('filtre par type, famille et grade, y compris « inconnu »', async () => {
    renderPage()
    await screen.findByRole('article', { name: 'Knee Shield' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'principe')
    expect(screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Les cadres (frames)'])
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Type' }), '')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Grade' }), '__inconnu__')
    expect(screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Kimura', 'Knee Shield'])
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Famille' }), 'Soumissions')
    expect(screen.getByText('Aucune fiche ne correspond à ces filtres.')).toBeInTheDocument()
  })
  it('le staff voit les rapprochements à arbitrer et enregistre une décision sans fusion', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /rapprochements à arbitrer/i })
    expect(within(box).getByText(/kimura depuis la garde fermée/i)).toBeInTheDocument()
    expect(within(box).getByText(/fiche existante : kimura/i)).toBeInTheDocument()
    await userEvent.click(within(box).getByRole('button', { name: /techniques distinctes/i }))
    expect(api.updateRow).toHaveBeenCalledWith('referenceReviews', 'r1', expect.objectContaining({ status: 'distinctes', resolved_by: 'u1' }))
    expect(await within(box).findByText(/aucun rapprochement en attente/i)).toBeInTheDocument()
  })
  it('le staff relance l\'import : un second passage n\'ajoute rien et le rapport le dit', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /importer ou mettre à jour le corpus base jjb/i }))
    expect(api.importReference).toHaveBeenCalledTimes(1)
    const payload = api.importReference.mock.calls[0][0] as { canonical_key: string }[]
    expect(payload).toHaveLength(165)
    expect(await screen.findByRole('status')).toHaveTextContent('0 ajoutée(s) · 0 rattachée(s) · 0 mise(s) à jour · 165 inchangée(s) · 1 rapprochement(s) à arbitrer')
  })
  it('un élève consulte et filtre, sans import, arbitrage ni édition', async () => {
    renderPage('eleve')
    await screen.findByRole('article', { name: 'Knee Shield' })
    expect(screen.queryByRole('button', { name: /importer/i })).toBeNull()
    expect(screen.queryByRole('region', { name: /rapprochements/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /modifier/i })).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Famille' })).toBeInTheDocument()
  })
  it('signale une erreur d\'import sans rien masquer', async () => {
    api.importReference.mockRejectedValueOnce(new Error('Import du référentiel réservé au staff'))
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /importer ou mettre à jour/i }))
    expect(await screen.findByText('Import du référentiel réservé au staff')).toBeInTheDocument()
  })
  it('affiche la proposition argumentée et permet de la valider en un clic, sans fusion', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /rapprochements à arbitrer/i })
    expect(within(box).getByText(/proposition : même technique/i)).toBeInTheDocument()
    expect(within(box).getByText(/la fiche source précise la position/i)).toBeInTheDocument()
    await userEvent.click(within(box).getByRole('button', { name: /valider la proposition/i }))
    expect(api.updateRow).toHaveBeenCalledWith('referenceReviews', 'r1', expect.objectContaining({ status: 'meme_technique', resolved_by: 'u1' }))
  })
  it('affiche les fiches associées sans fusion (rapprochements appliqués)', async () => {
    renderPage()
    const card = await screen.findByRole('article', { name: 'Kimura' })
    expect(within(card).getByText(/associée à : kimura depuis la garde fermée/i)).toBeInTheDocument()
  })
})
