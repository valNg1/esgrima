import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import type { Role } from '../../types'
import { tech, experience, resource } from '../../test/fixtures'

const ADMIN = 'admin-id'
const ELEVE = 'eleve-id'
const db: Record<string, unknown[]> = {}
const insertRow = vi.fn()
const saveWeeklyHours = vi.fn()
// Hors autoévaluation (P0 07/12) : la fiche affiche aussi les étoiles de « Mon autoévaluation ».
const radioOutside = (name: RegExp) => screen.getAllByRole('radio', { name }).filter((r) => !r.closest('[aria-label="Mon autoévaluation"]'))[0]
const findRadioOutside = async (name: RegExp) => { await screen.findAllByRole('radio', { name }); return radioOutside(name) }

vi.mock('../../lib/api', () => ({
  listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]),
  fetchStaffIds: () => Promise.resolve([ADMIN]),
  insertRow: (...a: unknown[]) => insertRow(...a),
  updateRow: vi.fn().mockResolvedValue({}), deleteRow: vi.fn(), deleteWhere: vi.fn(), uploadFile: vi.fn(), removeFile: vi.fn(),
  signedFileUrl: vi.fn().mockResolvedValue('https://s'), saveWeeklyHours: (...a: unknown[]) => saveWeeklyHours(...a),
}))
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer: vi.fn() }) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-05' }))
import WeeklyEngagement from '../../components/WeeklyEngagement'
import Dashboard from '../Dashboard'
import IntensityPage from '../IntensityPage'
import Library from '../Library'
import Capsule from '../Capsule'

beforeEach(() => {
  db.techniques = [
    tech({ id: 'k', name: 'Kimura', owner_id: ADMIN, created_at: '2026-12-02T10:00:00Z', steps: 'Saisir le poignet', mastery: 3 }),
    tech({ id: 't', name: 'Triangle', owner_id: ADMIN, created_at: '2026-12-03T10:00:00Z' }),
    tech({ id: 'p', name: 'Capsule privée autre élève', owner_id: 'other' }),
  ]
  db.weeklyVolume = [{ owner_id: ADMIN, week_start: '2026-11-30', hours: 8, updated_at: '2026-12-01' }]
  db.experiences = [experience({ id: 'xa', technique_id: 'k', owner_id: ADMIN, rating: 2, comment: 'note perso admin' })]
  db.resources = [resource({ id: 'rv', owner_id: ADMIN, kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo du prof', rating: 1, rating_comment: 'avis perso admin' })]
  db.resourceLinks = [{ resource_id: 'rv', technique_id: 'k', owner_id: ADMIN, created_at: '' }]
  db.sessions = []
  insertRow.mockReset(); saveWeeklyHours.mockReset()
})

function as(role: Role, user: string, ui: React.ReactNode, path = '/') {
  const value: SessionState = { loading: false, userId: user, email: 'x', member: { user_id: user, role, display_name: 'V' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Routes><Route path="*" element={ui} /><Route path="/capsule/:id" element={<Capsule />} /></Routes></MemoryRouter></SessionContext.Provider>)
}

// Sprint UX : le volume collectif a quitté l'accueil pour la vue détaillée Intensité (/intensite).
describe('DEC-015 — heures collectives', () => {
  it('élève : voit les heures saisies par l’Admin, sans saisie ni modification', async () => {
    as('eleve', ELEVE, <IntensityPage />)
    const row = await screen.findByRole('listitem', { name: /S49/ })
    expect(row).toHaveTextContent('8 h')
    expect(row).toHaveTextContent('2 techniques ajoutées')
    expect(screen.queryByRole('button', { name: /modifier les heures/i })).toBeNull()
    expect(screen.queryByText(/heures à renseigner/i)).toBeNull()
  })
  it('admin : garde la saisie des heures', async () => {
    as('admin', ADMIN, <IntensityPage />)
    expect(await screen.findByRole('button', { name: /modifier les heures S49/i })).toHaveTextContent('8 h')
  })
})

describe('DEC-016 — bibliothèque partagée', () => {
  it('élève : les capsules du professeur dans les objectifs (Entraînement, Sprint 2) et dans le calendrier, jamais celles d’un autre élève', async () => {
    // Sprint GARRA : l'accueil propose des missions sur la bibliothèque partagée, jamais sur la capsule d'un autre élève.
    as('eleve', ELEVE, <WeeklyEngagement />)
    const box = await screen.findByRole('region', { name: /mes objectifs/i })
    expect(within(box).getAllByRole('link').some((l) => /\/capsule\/(k|t)\b/.test(l.getAttribute('href') ?? ''))).toBe(true)
    expect(box).not.toHaveTextContent(/autre élève/)
  })
  it('élève : calendrier des capsules partagées', async () => {
    as('eleve', ELEVE, <Library />, '/bibliotheque')
    expect(await screen.findByRole('button', { name: /kimura/i })).toBeInTheDocument()
    expect(screen.queryByText(/autre élève/)).toBeNull()
  })
  it('élève : fiche en lecture seule, sans la maîtrise de l’Admin', async () => {
    as('eleve', ELEVE, <Library />, '/bibliotheque?t=k')
    expect(await screen.findByRole('button', { name: /ouvrir la technique/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^modifier$/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /^supprimer$/i })).toBeNull()
    expect(screen.queryByText('Maîtrise')).toBeNull()
  })
  it('admin : garde la modification de ses capsules', async () => {
    as('admin', ADMIN, <Library />, '/bibliotheque?t=k')
    expect(await screen.findByRole('button', { name: /^modifier$/i })).toBeInTheDocument()
  })
  it('élève : explication de la capsule, contenus du professeur, évaluation personnelle', async () => {
    insertRow.mockImplementation((k: string, row: Record<string, unknown>) => Promise.resolve({ id: k === 'sessions' ? 's-new' : 'e-new', ...row }))
    as('eleve', ELEVE, <Capsule />, '/capsule/k')
    expect(await screen.findByText(/saisir le poignet/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /ressources/i }))
    const prof = screen.getByRole('region', { name: /du professeur/i })
    expect(within(prof).getByTitle(/démo du prof/i)).toBeInTheDocument()
    expect(prof).not.toHaveTextContent('avis perso admin')
    expect(within(prof).queryByRole('radio')).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: /expériences/i }))
    expect(screen.queryByText(/note perso admin/)).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: 'Drill' }))
    await userEvent.click(radioOutside(/3 étoiles/i))
    expect(insertRow).toHaveBeenCalledWith('experiences', expect.objectContaining({ technique_id: 'k', efficacy: 3 }))
  })
})

describe('DEC-017 — raccourci révision (objectifs dans Entraînement depuis le Sprint 2)', () => {
  it('élève : raccourci contextuel vers sa révision', async () => {
    db.experiences = [experience({ id: 'me1', technique_id: 'k', owner_id: ELEVE, rating: 2, experienced_on: '2026-12-01' })]
    as('eleve', ELEVE, <WeeklyEngagement />)
    const card = await screen.findByRole('link', { name: /consolide kimura/i })
    expect(card).toHaveAttribute('href', '/capsule/k?onglet=experiences')
    expect(card).toHaveTextContent(/\+10 XP/)
  })
  it('capsule ouverte directement sur Expériences depuis une recommandation', async () => {
    as('eleve', ELEVE, <Capsule />, '/capsule/k?onglet=experiences')
    expect(await screen.findByRole('tab', { name: /expériences/i })).toHaveAttribute('aria-selected', 'true')
  })
})

describe('Planning du club', () => {
  // Sprint GARRA : la vie du club (Planning, Culture JJB, Presentes) passe en navigation secondaire « Découvrir ».
  it('accessible par la navigation secondaire, plus sur l’accueil', async () => {
    const { SECTIONS } = await import('../../lib/roles')
    expect(SECTIONS.find((x) => x.label === 'Entraînement')!.links.some((l) => l.to === '/planning')).toBe(true)
    as('eleve', ELEVE, <Dashboard />)
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(screen.queryByRole('link', { name: /planning du club/i })).toBeNull()
  })
})
