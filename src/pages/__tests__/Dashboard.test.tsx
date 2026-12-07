import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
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
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: vi.fn() }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import Dashboard from '../Dashboard'

function renderDash(role: Role = 'eleve') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => { localStorage.clear(); seed() })

describe('Accueil Sprint 2 — cinq blocs (UX 2.0)', () => {
  it('ordre : profil, enregistrer, progression, mon jeu, mes inspirations', async () => {
    const { container } = renderDash()
    await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect([...container.querySelectorAll('[data-home]')].map((e) => e.getAttribute('data-home'))).toEqual(['profil', 'enregistrer', 'progression', 'jeu', 'inspirations'])
  })
  it('profil : nom, emblème, statut avec barrettes, heures, techniques, points, accès au profil détaillé ; ni rôle ni e-mail', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByText('Val')).toBeInTheDocument()
    expect(within(box).getByRole('img', { name: 'Emblème Contender' })).toBeInTheDocument()
    expect(within(box).getByRole('heading', { name: 'Contender' })).toBeInTheDocument()
    expect(within(box).getByRole('list', { name: /barrettes : 0 sur 4/i })).toBeInTheDocument()
    expect(within(box).getByTestId('stat-hours')).toHaveTextContent('3 h')
    expect(within(box).getByTestId('stat-techniques')).toHaveTextContent('2')
    expect(within(box).getByTestId('stat-xp')).toHaveTextContent('70')
    expect(within(box).getByRole('link', { name: /mon profil détaillé/i })).toHaveAttribute('href', '/progression')
    expect(box).not.toHaveTextContent(/Élève|@|ceinture/i)
  })
  it('enregistrer : action principale, formulaire existant', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /enregistrer un entraînement/i })
    expect(within(box).getByRole('link', { name: 'Enregistrer un entraînement' })).toHaveAttribute('href', '/journal?nouvelle=1')
  })
  it('progression (Lot A) : prochaine barrette, points restants, équivalences heures / techniques, combinaison', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /ma progression/i })
    expect(box).toHaveTextContent(/Prochaine barrette\s*:\s*Contender I/)
    expect(within(box).getByRole('progressbar', { name: /contender i$/i })).toHaveAttribute('aria-valuenow', '17')
    expect(box).toHaveTextContent(/Encore 330 points/)
    expect(box).toHaveTextContent(/soit 33 heures, 4 nouvelles techniques acquises ou 5 de tes techniques historiques acquises/)
    expect(box).not.toHaveTextContent(/Encore \d+ techniques|seuil de \d+ heures/i)
    expect(box).toHaveTextContent(/ne mesure pas la maîtrise/i)
    expect(within(box).getByRole('link', { name: /mes accomplissements/i })).toHaveAttribute('href', '/conquistas')
  })
  it('progression : barrettes acquises affichées, statut + barrette (630 points → Contender I)', async () => {
    db = { ...db, techniques: Array.from({ length: 31 }, (_, i) => tech({ id: `x${i}`, name: `T${i}`, owner_id: 'prof' })), experiences: [], sessions: [session({ id: 's', session_date: '2026-12-01', duration_min: 60, technique_ids: Array.from({ length: 31 }, (_, i) => `x${i}`) })] }
    renderDash()
    const profil = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(profil).getByRole('heading', { name: 'Contender I' })).toBeInTheDocument()
    expect(within(profil).getByRole('list', { name: /barrettes : 1 sur 4/i })).toBeInTheDocument()
    const box = screen.getByRole('region', { name: /ma progression/i })
    expect(box).toHaveTextContent(/31 techniques travaillées · 0 acquise/)
    expect(box).toHaveTextContent(/Prochaine barrette\s*:\s*Contender II/)
    expect(box).toHaveTextContent(/Encore 170 points/)
  })
  it('mon jeu : aucune note historique transformée en préférence, état vide avec accès à l’arsenal', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mon jeu/i })
    expect(box).not.toHaveTextContent(/Kimura|Triangle/)
    expect(within(box).getByRole('link', { name: /mon arsenal/i })).toHaveAttribute('href', '/bagage')
  })
  it('mes inspirations : aucun combattant ni vidéo inventés, ajout et accès à l’espace Inspiration', async () => {
    renderDash()
    const box = await screen.findByRole('region', { name: /mes inspirations/i })
    expect(box).toHaveTextContent(/aucun combattant suivi/i)
    expect(within(box).getByRole('link', { name: /ajouter un combattant/i })).toHaveAttribute('href', '/inspiration')
    expect(within(box).getByRole('link', { name: /espace inspiration/i })).toHaveAttribute('href', '/inspiration')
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
    expect(within(box).getByTestId('stat-xp')).toHaveTextContent('70')
  })
  it('membre sans historique : Contender, 0 point', async () => {
    db = { ...db, sessions: [], experiences: [] }
    renderDash()
    const box = await screen.findByRole('region', { name: /mon profil de combattant/i })
    expect(within(box).getByTestId('stat-xp')).toHaveTextContent('0')
    expect(within(box).getByTestId('stat-hours')).toHaveTextContent('0 h')
    expect(screen.getByRole('region', { name: /ma progression/i })).toHaveTextContent(/soit 40 heures ou 4 nouvelles techniques acquises/)
    expect(screen.getByRole('region', { name: /ma progression/i })).not.toHaveTextContent(/historiques/)
  })
})

describe('Lot A — célébration seulement après chargement des données', () => {
  it('première visite : les paliers déjà acquis ne déclenchent aucune animation, même une fois les données chargées', async () => {
    db = { ...db, techniques: Array.from({ length: 31 }, (_, i) => tech({ id: `x${i}`, name: `T${i}`, owner_id: 'prof' })), experiences: [], sessions: [session({ id: 's', session_date: '2026-12-01', duration_min: 60, technique_ids: Array.from({ length: 31 }, (_, i) => `x${i}`) })] }
    renderDash()
    const profil = await screen.findByRole('region', { name: /mon profil de combattant/i })
    await within(profil).findByRole('heading', { name: 'Contender I' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
