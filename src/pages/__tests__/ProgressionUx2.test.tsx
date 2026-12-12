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

import ProgressionPage from '../ProfileDetailPage'

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><ProgressionPage /></MemoryRouter></SessionContext.Provider>)
}

describe('Comprendre ma progression — mise à jour UX 2.0', () => {
  it('affiche les heures personnelles et les deux écarts vers Prospect', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: 'Où j’en suis' })
    expect(await within(box).findByText('Contender')).toBeVisible()
    expect(box).toHaveTextContent('58 h 30')
    expect(box).toHaveTextContent(/Vers Prospect \(100 h et 2 stripes\).*41,5 h · 0 stripe acquise · 2 à acquérir/)
  })
  it('garde les raccourcis d’activité et d’arsenal', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: /mon activité sportive/i })).toHaveAttribute('href', '/intensite')
    expect(screen.getAllByRole('link', { name: /mon arsenal technique/i })[0]).toHaveAttribute('href', '/bagage')
  })
})
