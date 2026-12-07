// ESG-0039 — « Comprendre ma progression » mis à jour (UX 2.0). Écrit avant l'implémentation.
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session } from '../../test/fixtures'

// Situation réelle du PO après l'import du 07/12/2026 : 39 capsules datées, 22 séances (58,5 h), 1 pratique notée.
const dates = Array.from({ length: 22 }, (_, i) => `2026-${i < 9 ? '10' : '11'}-${String(1 + (i % 9) * 3).padStart(2, '0')}`)
const db: Record<string, unknown[]> = {
  techniques: Array.from({ length: 39 }, (_, i) => tech({ id: `t${i}`, name: `Tech ${i}`, learned_on: '2026-11-01', tags: ['esg-0002'] })),
  sessions: dates.map((d, i) => session({ id: `s${i}`, session_date: d, duration_min: i === 0 ? 90 + 1530 : 90 })),
  experiences: [experience({ id: 'e1', technique_id: 't0', experienced_on: '2026-12-05' })],
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve([]), listRows: (k: string) => Promise.resolve(db[k] ?? []) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-07' }))

import ProgressionPage from '../ProgressionPage'

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProgressionPage /></MemoryRouter></SessionContext.Provider>)
}

describe('Comprendre ma progression — mise à jour UX 2.0', () => {
  it('« Où j’en suis » : statut et barrettes, prochaine étape, points restants et équivalences (revue PO 07/12)', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: 'Où j’en suis' })
    expect(box).toHaveTextContent('Contender I')
    expect(box).toHaveTextContent('605 points')
    expect(box).toHaveTextContent(/Prochaine barrette : Contender II/)
    expect(box).toHaveTextContent(/Encore 195 points, soit 20 heures, 2 nouvelles techniques acquises ou 3 de tes techniques historiques acquises/)
    expect(within(box).getAllByRole('progressbar')).toHaveLength(1)
  })
  it('explique ce qu’est une technique acquise (ARB-01)', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: 'Où j’en suis' })
    expect(box).toHaveTextContent(/39 techniques dans ta bibliothèque/)
    expect(box).toHaveTextContent(/1 technique pratiquée/)
    expect(box).toHaveTextContent(/0 acquise : une technique est acquise quand sa fiche a une vidéo et que tu notes une expérience avec une efficacité d’au moins 4\/5/)
    expect(within(box).getByRole('link', { name: /noter une pratique/i })).toHaveAttribute('href', '/bibliotheque')
  })
  it('quatre mesures à ne pas confondre, avec les niveaux en vigueur', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: 'Quatre mesures à ne pas confondre' })
    for (const t of [/grade/i, /statut ESGRIMA/i, /Contender → Champion/, /niveau d’activité/i, /Découverte → Très intensif/, /couverture technique/i, /Premiers pas → Arsenal étendu/]) expect(box).toHaveTextContent(t)
    expect(within(box).getByRole('link', { name: /mon activité sportive/i })).toHaveAttribute('href', '/intensite')
    expect(within(box).getByRole('link', { name: /mon arsenal technique/i })).toHaveAttribute('href', '/bagage')
  })
})
