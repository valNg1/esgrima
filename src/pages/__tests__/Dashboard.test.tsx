import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session, giftEvent, gift } from '../../test/fixtures'
import type { Role } from '../../types'

let db: Record<string, unknown[]> = {}
function seed() {
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof' })],
    experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5, comment: 'verbatim secret' }),
      experience({ id: '2', technique_id: 't', rating: 2, comment: 'angle trop fermé' }),
      experience({ id: '3', technique_id: 'k', rating: 5, owner_id: 'autre' }),
    ],
    sessions: [
      session({ id: 's1', session_date: '2026-12-01', duration_min: 300, rating: null }),
      session({ id: 's2', session_date: '2026-11-25', duration_min: 180, rating: 4 }),
      session({ id: 'x', session_date: '2026-12-02', duration_min: 900, owner_id: 'autre', rating: null }),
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

describe('Accueil — Sprint UX', () => {
  it('ordre imposé : hero, identité, à toi de jouer, planning, culture', async () => {
    renderDash()
    await screen.findByRole('link', { name: /intensité de pratique/i })
    const order = ['hero', 'identite', 'a-toi-de-jouer', 'planning', 'decouverte']
    const nodes = order.map((id) => document.querySelector(`[data-home="${id}"]`))
    nodes.forEach((n) => expect(n).not.toBeNull())
    for (let i = 1; i < nodes.length; i++) expect(nodes[i - 1]!.compareDocumentPosition(nodes[i]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('le graphique horizontal d’activité du club n’est plus sur l’accueil', async () => {
    renderDash()
    await screen.findByRole('link', { name: /intensité de pratique/i })
    expect(screen.queryByRole('heading', { name: /activité du club/i })).toBeNull()
    expect(screen.queryByRole('meter', { name: /heures s49/i })).toBeNull()
  })
  it('carte Intensité : heures PERSONNELLES (pas les 12 h collectives), persona, lien détail', async () => {
    renderDash()
    const card = await screen.findByRole('link', { name: /intensité de pratique/i })
    expect(card).toHaveAttribute('href', '/intensite')
    expect(await within(card).findByText('Fighter')).toBeInTheDocument()
    expect(card).toHaveTextContent('5 h')
    expect(card).toHaveTextContent('4 h')
    expect(card).not.toHaveTextContent('12 h')
    expect(card).not.toHaveTextContent('15 h')
  })
  it('carte Bagage technique : capsules distinctes évaluées par moi', async () => {
    renderDash()
    const card = await screen.findByRole('link', { name: /bagage technique/i })
    expect(card).toHaveAttribute('href', '/bagage')
    expect(await within(card).findByText('Explorer')).toBeInTheDocument()
    expect(card).toHaveTextContent('2 techniques explorées')
    expect(card).toHaveTextContent(/8 de plus pour Technician/)
  })
  it('À toi de jouer : actions réelles et cliquables', async () => {
    renderDash()
    const box = (await screen.findByRole('heading', { name: /à toi de jouer/i })).closest('section')!
    expect(await within(box).findByRole('link', { name: /évaluer ta séance/i })).toHaveAttribute('href', '/journal#seance-s1')
    expect(within(box).getByRole('link', { name: /1 cadeau à ouvrir/i })).toHaveAttribute('href', '/presentes')
    expect(within(box).getByRole('link', { name: /réviser triangle/i })).toHaveAttribute('href', '/chief-of-staff')
  })
  it('planning Infinity Combat et découverte culturelle conservés', async () => {
    renderDash()
    expect(await screen.findByRole('link', { name: /planning du club/i })).toHaveAttribute('href', '/planning')
    expect(await screen.findByText('Les origines du JJB')).toBeInTheDocument()
  })
  it('aucun verbatim affiché sur l’accueil', async () => {
    renderDash()
    await screen.findByRole('link', { name: /bagage technique/i })
    expect(screen.queryByText(/verbatim secret|angle trop fermé/)).toBeNull()
  })
  it('cas sans données personnelles : statut non renseigné, aucun niveau imposé', async () => {
    db = { techniques: db.techniques, experiences: [], sessions: [], weeklyVolume: db.weeklyVolume, giftEvents: [], giftCatalog: [] }
    renderDash()
    const card = await screen.findByRole('link', { name: /intensité de pratique/i })
    expect(await within(card).findByText(/non renseigné/i)).toBeInTheDocument()
    expect(card).not.toHaveTextContent(/Rookie|Practitioner|Fighter|Warrior|Gladiator/)
    const box = (await screen.findByRole('heading', { name: /à toi de jouer/i })).closest('section')!
    expect(within(box).getByRole('link', { name: /renseigner tes heures/i })).toHaveAttribute('href', '/journal?nouvelle=1')
    seed()
  })
  it('Admin : même accueil personnel, sans classement entre élèves', async () => {
    renderDash('admin')
    await screen.findByRole('link', { name: /intensité de pratique/i })
    expect(screen.queryByText(/classement|rang/i)).toBeNull()
  })
})
