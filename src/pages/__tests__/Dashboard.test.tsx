import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session, giftEvent, gift } from '../../test/fixtures'
import type { Role } from '../../types'

let db: Record<string, unknown[]> = {}
function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof' }), tech({ id: 'o', name: 'Omoplata', owner_id: 'prof', created_at: '2026-11-20T00:00:00Z' })],
    experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5, comment: 'verbatim secret', experienced_on: '2026-11-10' }),
      experience({ id: '2', technique_id: 't', rating: 2, comment: 'angle trop fermé', experienced_on: '2026-12-02' }),
      experience({ id: '3', technique_id: 'k', rating: 5, owner_id: 'autre' }),
    ],
    sessions: [
      session({ id: 's1', session_date: '2026-12-01', duration_min: 120 }),
      session({ id: 's2', session_date: '2026-11-25', duration_min: 60 }),
      session({ id: 'x', session_date: '2026-12-02', duration_min: 900, owner_id: 'autre' }),
    ],
    weeklyVolume: [{ owner_id: 'prof', week_start: '2026-11-30', hours: 12, updated_at: '' }],
    giftEvents: [giftEvent({ id: 'g', gift_id: 'c1' })],
    giftCatalog: [gift({ id: 'c1', title: 'Les origines du JJB' })],
  }
}
seed()
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: vi.fn(), saveProgressSnapshot: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import Dashboard from '../Dashboard'
import ProgressionPage from '../ProgressionPage'

function renderProgression() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProgressionPage /></MemoryRouter></SessionContext.Provider>)
}
function renderDash(role: Role = 'eleve') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => { localStorage.clear(); seed() })

describe('Accueil Sprint 2 — cinq blocs (UX 2.0)', () => {
  it('ordre (PO 13/12) : enregistrer un entraînement en tête, puis profil (statut), Road to Black Belt, mon jeu — Ma conquête technique n’est plus sur l’Accueil', async () => {
    const { container } = renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect([...container.querySelectorAll('[data-home]')].map((e) => e.getAttribute('data-home'))).toEqual(['profil', 'rtbb', 'enregistrer', 'jeu'])
    expect(screen.queryByRole('region', { name: /ma conquête technique/i })).toBeNull()
  })
  it('affiche le statut, les heures et les stripes de son profil', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByText('Val')).toBeInTheDocument()
    expect(await within(box).findByRole('heading', { name: 'Contender' })).toBeInTheDocument()
    expect(within(box).getByTestId('stat-hours')).toHaveTextContent('3 h')
    expect(within(box).getByTestId('stat-progression')).toHaveTextContent(/97 h.*0 stripe acquise · 2 à acquérir/)
    expect(within(box).getByRole('link', { name: /mon profil détaillé/i })).toHaveAttribute('href', '/profil-detaille')
    expect(box).not.toHaveTextContent(/Élève|@|points d’expérience/i)
  })
  it('enregistrer : action principale, formulaire existant', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /enregistrer un entraînement/i })
    expect(within(box).getByRole('link', { name: 'Enregistrer un entraînement' })).toHaveAttribute('href', '/journal?nouvelle=1')
  })
  it('progression : affiche les deux conditions du prochain statut', async () => {
    renderProgression()
    const box = await screen.findByRole('region', { name: /ma progression/i })
    await within(box).findByText('Prospect')
    expect(box).toHaveTextContent(/Vers Prospect.*encore 97 h · 0 stripe acquise · 2 à acquérir/)
    expect(within(box).getByRole('link', { name: /mes accomplissements/i })).toHaveAttribute('href', '/conquistas')
  })
  it('plus de techniques travaillées ne remplace ni les heures ni les stripes', async () => {
    db.sessions = [session({ id: 's', duration_min: 60, session_date: '2026-12-01', technique_ids: ['k', 't', 'o'] })]
    renderProgression()
    await screen.findByRole('heading', { name: 'Ma progression' })
    expect(screen.getByRole('region', { name: /ma progression/i })).toHaveTextContent('99 h · 0 stripe acquise · 2 à acquérir')
  })
  it('mon jeu : aucune note historique transformée en préférence, état vide avec accès à l’arsenal', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon jeu/i })
    expect(box).not.toHaveTextContent(/Kimura|Triangle/)
    expect(within(box).getByRole('link', { name: /mon arsenal/i })).toHaveAttribute('href', '/bagage')
  })
  it('mes inspirations : retiré de l’Accueil (emplacement principal : onglet Inspiration)', async () => {
    renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(screen.queryByRole('region', { name: /mes inspirations/i })).toBeNull()
  })
  it('engagement hebdomadaire et missions déplacés hors de l’accueil', async () => {
    renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(screen.queryByRole('region', { name: /mon engagement/i })).toBeNull()
    expect(screen.queryByRole('meter')).toBeNull()
  })
  it('isolation : les 15 h d’un autre membre ne comptent pas', async () => {
    renderDash('admin')
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByTestId('stat-hours')).toHaveTextContent('3 h')
  })
  it('membre sans historique : Contender, zéro stripe', async () => {
    db = { ...db, sessions: [], experiences: [] }
    const { unmount } = renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    await within(box).findByRole('heading', { name: 'Contender' })
    expect(within(box).getByTestId('stat-progression')).toHaveTextContent(/100 h.*0 stripe acquise · 2 à acquérir/)
    expect(within(box).getByTestId('stat-hours')).toHaveTextContent('0 h')
    unmount()
    renderProgression()
    await screen.findByRole('heading', { name: 'Ma progression' })
    expect(screen.getByRole('region', { name: /ma progression/i })).toHaveTextContent(/encore 100 h · 0 stripe acquise · 2 à acquérir/)
    expect(screen.getByRole('region', { name: /ma progression/i })).not.toHaveTextContent(/historiques/)
  })
})

describe('Lot A — célébration seulement après chargement des données', () => {
  it('première visite : les paliers déjà acquis ne déclenchent aucune animation, même une fois les données chargées', async () => {
    db = { ...db, techniques: Array.from({ length: 31 }, (_, i) => tech({ id: `x${i}`, name: `T${i}`, owner_id: 'prof' })), experiences: [], sessions: [session({ id: 's', session_date: '2026-12-01', duration_min: 60, technique_ids: Array.from({ length: 31 }, (_, i) => `x${i}`) })] }
    renderDash()
    const profil = await screen.findByRole('region', { name: /mon profil de combattant/i })
    await within(profil).findByRole('heading', { name: 'Contender' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Accueil — retour PO du 13/12', () => {
  it('le bouton Enregistrer un entraînement suit le bloc de statut et précède l’arsenal', async () => {
    renderDash()
    const profil = await screen.findByRole('region', { name: /mon profil de combattant/i })
    const link = screen.getByRole('link', { name: /enregistrer un entraînement/i })
    expect(profil.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const jeu = document.querySelector('[data-home="jeu"]') as Element
    expect(link.compareDocumentPosition(jeu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('un clic sur un axe du radar ouvre la famille dans l’onglet Techniques', async () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
    const Where = () => { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search + l.hash}</p> }
    render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<Dashboard />} /><Route path="/bagage" element={<Where />} /></Routes></MemoryRouter></SessionContext.Provider>)
    await userEvent.click(await screen.findByRole('button', { name: /^soumissions · /i }))
    expect(await screen.findByTestId('where')).toHaveTextContent('/bagage?famille=Soumissions')
  })
})
