import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, resource } from '../../test/fixtures'

const db: Record<string, unknown[]> = {}
const assessTechnique = vi.fn().mockResolvedValue(undefined)
const saveAssessment = vi.fn()
const insertRow = vi.fn()
const updateRow = vi.fn()
// Hors autoévaluation (P0 07/12) : la fiche affiche aussi les étoiles de « Mon autoévaluation ».
const radioOutside = (name: RegExp) => screen.getAllByRole('radio', { name }).filter((r) => !r.closest('[aria-label="Mon autoévaluation"]'))[0]
const findRadioOutside = async (name: RegExp) => { await screen.findAllByRole('radio', { name }); return radioOutside(name) }

vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1']),
  listRows: (key: string) => Promise.resolve([...(db[key] ?? [])]),
  insertRow: (...a: unknown[]) => insertRow(...a),
  updateRow: (...a: unknown[]) => updateRow(...a),
  assessTechnique: (...a: unknown[]) => assessTechnique(...a),
  saveAssessment: (...a: unknown[]) => saveAssessment(...a),
  deleteRow: vi.fn(), deleteWhere: vi.fn(), uploadFile: vi.fn(), removeFile: vi.fn(), signedFileUrl: vi.fn().mockResolvedValue('https://s'),
}))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-05' }))

const offer = vi.fn().mockResolvedValue(undefined)
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer }) }))
import Capsule from '../Capsule'

function Where() { return <p data-testid="where">{useLocation().pathname}</p> }

function renderCapsule(id = 'k') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  return render(
    <SessionContext.Provider value={value}>
      <MemoryRouter initialEntries={[`/capsule/${id}`]}>
        <Routes><Route path="/capsule/:id" element={<><Capsule /><Where /></>} /></Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  insertRow.mockReset()
  offer.mockClear()
  updateRow.mockReset()
  db.techniques = [
    tech({ id: 'a', name: 'Americana', code: 'ESG-T-0036', learned_on: '2026-12-03' }),
    tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', steps: '1. Figure-quatre\n2. Rotation', key_points: 'Coude collé', original_note: '2. Kimura.' }),
  ]
  db.sessions = []
  db.experiences = [experience({ id: 'e1', technique_id: 'k', comment: 'bloqué en randori', feeling: 'difficulte' })]
  db.resources = []
  db.resourceLinks = []
  db.assessments = []
})

describe('Capsule', () => {
  it('ouvre une capsule : 4 espaces, étapes en cartes, notes conservées', async () => {
    renderCapsule()
    expect(await screen.findByRole('heading', { level: 1, name: 'Kimura' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((t) => t.textContent?.replace(/[^\p{L}]/gu, ''))).toEqual(['Technique', 'Ressources', 'Expériences', 'Progression'])
    const steps = screen.getByRole('list', { name: /étapes/i })
    expect(within(steps).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['1Figure-quatre', '2Rotation'])
    expect(screen.getByText('2. Kimura.')).toBeInTheDocument()
  })

  it('ESG-012 : une étoile = expérience enregistrée (séance du jour créée)', async () => {
    insertRow.mockImplementation((key: string, row: Record<string, unknown>) => Promise.resolve({ id: key === 'sessions' ? 's-new' : 'e-new', ...row }))
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /expériences/i }))
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(radioOutside(/4 étoiles/i))
    expect(insertRow).toHaveBeenNthCalledWith(1, 'sessions', { session_date: '2026-12-05', session_type: 'cours', technique_ids: ['k'] })
    expect(insertRow).toHaveBeenNthCalledWith(2, 'experiences', { technique_id: 'k', session_id: 's-new', experienced_on: '2026-12-05', context: 'cours', feeling: 'reussi', efficacy: 4, comment: null })
    expect(offer).toHaveBeenCalledWith('experience:e-new')
  })

  it('ESG-011 : une vidéo ajoutée reste visible après rechargement de la capsule', async () => {
    insertRow.mockImplementation((key: string, row: Record<string, unknown>) => {
      if (key === 'resources') { const r = resource({ id: 'r-new', ...row }); db.resources.push(r); return Promise.resolve(r) }
      if (key === 'resourceLinks') { db.resourceLinks.push({ owner_id: 'u1', created_at: '', ...row }); return Promise.resolve(row) }
      return Promise.resolve({ id: 'x', ...row })
    })
    const first = renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /ressources/i }))
    await userEvent.click(screen.getByRole('button', { name: /^\+ ajouter/i }))
    await userEvent.click(screen.getByRole('button', { name: /vidéo ou lien/i }))
    await userEvent.click(screen.getByLabelText(/lien vidéo/i))
    await userEvent.paste('Kimura 🔥 https://youtu.be/abcdEFGH123?si=Q')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer le lien/i }))
    expect(insertRow).toHaveBeenCalledWith('resources', { kind: 'youtube', url: 'https://youtu.be/abcdEFGH123?si=Q', title: '' })
    expect(offer).toHaveBeenCalledWith('resource:r-new')
    expect(await screen.findByTitle(/vidéo/i)).toBeInTheDocument()
    first.unmount()
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /ressources/i }))
    expect(await screen.findByTitle(/vidéo/i)).toHaveAttribute('src', expect.stringContaining('abcdEFGH123'))
  })

  it('ESG-013 : évaluer une vidéo met à jour la ressource', async () => {
    db.resources = [resource({ id: 'v', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo' })]
    db.resourceLinks = [{ resource_id: 'v', technique_id: 'k', owner_id: 'u1', created_at: '' }]
    updateRow.mockResolvedValue({})
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /ressources/i }))
    await userEvent.click(await findRadioOutside(/5 étoiles/i))
    expect(updateRow).toHaveBeenCalledWith('resources', 'v', { rating: 5, rating_comment: null, rated_at: expect.any(String) })
    expect(offer).toHaveBeenCalledWith('video_rating:v')
  })

  it('Presentes : modifier l’avis d’une vidéo déjà notée n’offre pas de cadeau', async () => {
    db.resources = [resource({ id: 'v', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo', rating: 3 })]
    db.resourceLinks = [{ resource_id: 'v', technique_id: 'k', owner_id: 'u1', created_at: '' }]
    updateRow.mockResolvedValue({})
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /ressources/i }))
    await userEvent.click(await findRadioOutside(/5 étoiles/i))
    expect(updateRow).toHaveBeenCalled()
    expect(offer).not.toHaveBeenCalled()
  })

  it('progression : étoiles ou ressenti historique, sans score', async () => {
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /progression/i }))
    expect(within(screen.getByRole('tabpanel')).getAllByText('bloqué en randori').length).toBeGreaterThan(0)
  })

  it('navigation : liens précédente/suivante et balayage', async () => {
    renderCapsule()
    expect(await screen.findByRole('link', { name: /précédente.*americana/i })).toHaveAttribute('href', '/capsule/a')
    const article = screen.getByRole('article')
    fireEvent.touchStart(article, { touches: [{ clientX: 50, clientY: 300 }] })
    fireEvent.touchEnd(article, { changedTouches: [{ clientX: 260, clientY: 310 }] })
    expect(screen.getByTestId('where')).toHaveTextContent('/capsule/a')
  })

  it('capsule introuvable', async () => {
    renderCapsule('zzz')
    expect(await screen.findByText(/technique introuvable/i)).toBeInTheDocument()
  })
})

describe('Capsule — modification d’une évaluation (DT)', () => {
  it('changer d’étoile après enregistrement met à jour sans créer de nouvelle expérience', async () => {
    insertRow.mockImplementation((key: string, row: Record<string, unknown>) => Promise.resolve({ id: key === 'sessions' ? 's-new' : 'e-new', ...row }))
    updateRow.mockResolvedValue({})
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: /expériences/i }))
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(radioOutside(/2 étoiles/i))
    await screen.findByRole('status')
    await userEvent.click(radioOutside(/5 étoiles/i))
    expect(insertRow.mock.calls.filter(([k]) => k === 'experiences')).toHaveLength(1)
    expect(updateRow).toHaveBeenCalledWith('experiences', 'e-new', { efficacy: 5, feeling: 'reussi' })
    expect(offer).toHaveBeenCalledTimes(1)
  })
})


describe('P0 07/12 — autoévaluation synchronisée avec le profil', () => {
  it('la fiche affiche la note enregistrée depuis le profil et permet de la modifier', async () => {
    db.assessments = [{ user_id: 'u1', technique_id: 'k', efficacy: 3, difficulty: null, preference: null, updated_at: '2026-12-07T19:00:00Z' }]
    renderCapsule()
    const box = await screen.findByRole('region', { name: /mon autoévaluation/i })
    const group = await within(box).findByRole('radiogroup', { name: 'Efficacité' })
    expect(within(group).getByRole('radio', { name: /^3 étoiles/ })).toBeChecked()
    await userEvent.click(within(group).getByRole('radio', { name: /^5 étoiles/ }))
    expect(assessTechnique).toHaveBeenCalledWith('k', 'efficacy', 5)
    expect(await within(box).findByText(/enregistré ✓/i)).toBeInTheDocument()
  })
})


describe('ESG-0055 — bouton Enregistrer sur la fiche', () => {
  it('enregistre les trois notes, confirme après relecture de la base, sans créer d’expérience', async () => {
    db.assessments = [{ user_id: 'u1', technique_id: 'k', ease: 2, efficacy: 4, experience: 5, difficulty: null, preference: null, updated_at: '2026-12-07T19:00:00Z' }]
    saveAssessment.mockResolvedValueOnce({ ease: 2, efficacy: 4, experience: 5 })
    renderCapsule()
    const box = await screen.findByRole('region', { name: /mon autoévaluation/i })
    await userEvent.click(await within(box).findByRole('button', { name: 'Enregistrer' }))
    expect(saveAssessment).toHaveBeenCalledWith('k', { ease: 2, efficacy: 4, experience: 5 })
    expect(await within(box).findByText('Évaluation enregistrée ✓')).toBeInTheDocument()
    expect(insertRow.mock.calls.filter(([k]) => k === 'experiences')).toHaveLength(0)
  })

  it('première évaluation d’une fiche : la confirmation reste affichée après le rechargement des notes', async () => {
    db.assessments = []
    assessTechnique.mockImplementation(async () => { db.assessments = [{ user_id: 'u1', technique_id: 'k', efficacy: 5, difficulty: null, preference: null, updated_at: 'x' }] })
    saveAssessment.mockResolvedValueOnce({ ease: null, efficacy: 5, experience: null })
    renderCapsule()
    const box = await screen.findByRole('region', { name: /mon autoévaluation/i })
    await userEvent.click(within(await within(box).findByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^5 étoiles/ }))
    await userEvent.click(within(box).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(box).findByText('Évaluation enregistrée ✓')).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 50))
    expect(within(box).getByText('Évaluation enregistrée ✓')).toBeInTheDocument()
    assessTechnique.mockReset(); assessTechnique.mockResolvedValue(undefined)
  })
})
