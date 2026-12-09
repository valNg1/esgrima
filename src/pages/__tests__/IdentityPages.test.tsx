import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session } from '../../test/fixtures'
import type { Role } from '../../types'

const db: Record<string, unknown[]> = {
  techniques: [
    tech({ id: 'k', name: 'Kimura', owner_id: 'prof', created_at: '2026-10-05T10:00:00Z', video_url: 'https://youtu.be/abcdefghijk' }),
    tech({ id: 't', name: 'Triangle', owner_id: 'prof', created_at: '2026-09-20T10:00:00Z' }),
    tech({ id: 'o', name: 'Omoplata', owner_id: 'prof', created_at: '2026-11-20T10:00:00Z' }),
    tech({ id: 'p', name: 'Perso autre', owner_id: 'autre' }),
  ],
  experiences: [
    experience({ id: '1', technique_id: 'k', rating: 5, context: 'randori', comment: 'verbatim secret' }),
    experience({ id: '2', technique_id: 't', rating: 2, context: 'drill' }),
  ],
  sessions: [session({ id: 's1', session_date: '2026-12-01', duration_min: 300 }), session({ id: 's2', session_date: '2026-11-25', duration_min: 180 }), session({ id: 'x', session_date: '2026-12-01', duration_min: 999, owner_id: 'autre' })],
  weeklyVolume: [{ owner_id: 'prof', week_start: '2026-11-30', hours: 12, updated_at: '' }],
}
const saveWeeklyHours = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: (...a: unknown[]) => saveWeeklyHours(...a) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import IntensityPage from '../IntensityPage'
import BaggagePage from '../BaggagePage'

function renderAs(ui: React.ReactNode, role: Role = 'eleve') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter>{ui}</MemoryRouter></SessionContext.Provider>)
}

describe('Vue détaillée Intensité', () => {
  it('volumes personnels et collectifs clairement séparés', async () => {
    renderAs(<IntensityPage />)
    const perso = (await screen.findByRole('heading', { name: /mes heures/i })).closest('section')!
    const club = screen.getByRole('heading', { name: /volume collectif du club/i }).closest('section')!
    expect(within(perso).getByRole('img', { name: /S49 : 5 h/ })).toBeInTheDocument()
    expect(within(perso).queryByText(/12 h/)).toBeNull()
    expect(await within(club).findByText('12 h')).toBeInTheDocument()
    expect(club).toHaveTextContent(/ne sont pas comptées dans tes heures/i)
  })
  it('semaine non renseignée ≠ zéro', async () => {
    renderAs(<IntensityPage />)
    expect(await screen.findByRole('img', { name: /S47 : non renseignée/ })).toBeInTheDocument()
  })
  it('cumul saison, moyenne, et les 5 niveaux avec niveau atteint', async () => {
    renderAs(<IntensityPage />)
    expect(await screen.findByText('8 h')).toBeInTheDocument()
    const levels = screen.getByRole('list', { name: /niveaux d’intensité/i })
    expect(within(levels).getAllByRole('listitem')).toHaveLength(5)
    expect(within(levels).getByText('Assidu').closest('li')).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText(/ne correspondent pas aux ceintures/i)).toBeInTheDocument()
  })
  it('élève : lecture seule du volume collectif ; staff : saisie conservée', async () => {
    const { unmount } = renderAs(<IntensityPage />)
    await screen.findByRole('heading', { name: /volume collectif du club/i })
    expect(screen.queryByRole('button', { name: /modifier les heures/i })).toBeNull()
    unmount()
    renderAs(<IntensityPage />, 'admin')
    const btn = (await screen.findAllByRole('button', { name: /modifier les heures S49/i }))[0]
    await userEvent.click(btn)
    await userEvent.clear(screen.getByLabelText(/heures d'entraînement S49/i))
    await userEvent.type(screen.getByLabelText(/heures d'entraînement S49/i), '10')
    await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(saveWeeklyHours).toHaveBeenCalledWith('2026-11-30', 10)
  })
})

describe('Vue détaillée Bagage technique', () => {
  it('galerie : vignette, note, semaine (RW-0002 : vue « Explorées et évaluées » supprimée)', async () => {
    renderAs(<BaggagePage />)
    await screen.findByRole('list', { name: /galerie/i })
    expect(screen.queryByRole('tab', { name: /explorées/i })).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: /évaluées positivement · 1/i }))
    const items = [null, ...within(screen.getByRole('list', { name: /galerie/i })).getAllByRole('link')] as HTMLElement[]
    expect(items[1].getAttribute('href')).toBe('/capsule/k')
    expect(items[1]).toHaveTextContent('S41')
    expect(within(items[1]).getByRole('img', { name: /5 sur 5/i })).toBeInTheDocument()
    expect(items[1].querySelector('img[src*="ytimg"]')).not.toBeNull()
  })
  it('vues conservées : enseignées, à consolider, positives', async () => {
    renderAs(<BaggagePage />)
    await screen.findByRole('list', { name: /galerie/i })
    await userEvent.click(screen.getByRole('tab', { name: /enseignées · 3/i }))
    expect(within(screen.getByRole('list', { name: /galerie/i })).getAllByRole('link')).toHaveLength(3)
    await userEvent.click(screen.getByRole('tab', { name: /à consolider · 1/i }))
    expect(within(screen.getByRole('list', { name: /galerie/i })).getByText('Triangle')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /évaluées positivement · 1/i }))
    expect(within(screen.getByRole('list', { name: /galerie/i })).getByText('Kimura')).toBeInTheDocument()
  })
  it('note subjective ≠ maîtrise certifiée ; pas de verbatim', async () => {
    renderAs(<BaggagePage />)
    expect(await screen.findByText(/ressenti personnel/i)).toBeInTheDocument()
    expect(screen.queryByText(/verbatim secret/)).toBeNull()
    expect(screen.queryByText(/Perso autre/)).toBeNull()
  })
  it('évaluations récentes conservées (consultation)', async () => {
    renderAs(<BaggagePage />)
    const box = (await screen.findByRole('heading', { name: /mes évaluations/i })).closest('section')!
    expect(box).toHaveTextContent('Kimura')
    expect(box).toHaveTextContent('Randori')
  })
})

describe('Sprint 1 UX 2.0 — Entraînement › Mon activité sportive', () => {
  it('revue PO 07/12 : « Mon rythme d’entraînement » remplace « Mon engagement » (ni jauge ni réglage)', async () => {
    renderAs(<IntensityPage />)
    const box = await screen.findByRole('region', { name: 'Mon rythme d’entraînement' })
    expect(within(box).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.queryByRole('region', { name: 'Mon engagement' })).toBeNull()
    expect(screen.queryByRole('meter', { name: /engagement/i })).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })
})
