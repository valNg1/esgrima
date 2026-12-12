import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: Array.from({ length: 39 }, (_, i) => tech({ id: `t${i}`, name: `Tech ${i}`, owner_id: 'prof' })),
  experiences: Array.from({ length: 10 }, (_, i) => experience({ id: `e${i}`, technique_id: 't0', experienced_on: `2026-11-${String(1 + i).padStart(2, '0')}` })),
  sessions: [session({ id: 's1', session_date: '2026-09-01' }), session({ id: 's2', session_date: '2026-10-15' }), session({ id: 'x', session_date: '2026-11-01', owner_id: 'autre' })],
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import ProgressionPage from '../ProfileDetailPage'
import ConquistasPage from '../ConquistasPage'

function renderAs(ui: React.ReactNode) {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter>{ui}</MemoryRouter></SessionContext.Provider>)
}

describe('Comprendre ma progression', () => {
  it('affiche les six seuils doubles et distingue le grade JJB', async () => {
    renderAs(<ProgressionPage />)
    const path = await screen.findByRole('list', { name: /parcours martial/i })
    const levels = within(path).getAllByRole('listitem')
    expect(levels).toHaveLength(6)
    expect(levels[2]).toHaveTextContent(/Prelim.*450 h.*6 stripe/)
    expect(levels[5]).toHaveTextContent(/Champion.*2.500 h.*30 stripe/)
    expect(screen.getByText(/grade JJB déclaré reste distinct/i)).toBeVisible()
  })
  it('donne accès aux distinctions historiques sans afficher les points', async () => {
    const { container } = renderAs(<ProgressionPage />)
    expect(await screen.findByRole('link', { name: 'Mes distinctions historiques' })).toHaveAttribute('href', '/conquistas')
    expect(container).not.toHaveTextContent(/points d’expérience|capital de points|\bXP\b/i)
  })

})

describe('Collection des Conquistas', () => {
  it('six distinctions, nom portugais et explication française, états réels', async () => {
    renderAs(<ConquistasPage />)
    const list = await screen.findByRole('list', { name: /collection/i })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(6)
    const esp = items.find((li) => li.textContent?.includes('Spécialiste'))!
    expect(esp).toHaveTextContent(/La spécialisation/)
    expect(esp).toHaveTextContent(/Débloquée le 10 nov\. 2026/)
    const volta = items.find((li) => li.textContent?.includes('Le retour'))!
    expect(volta).toHaveTextContent(/Débloquée le 15 oct\. 2026/)
    const cem = items.find((li) => li.textContent?.includes('Cent heures'))!
    expect(cem).toHaveTextContent(/3 \/ 100 heures/)
    expect(screen.getByText(/2 \/ 6 débloquées/)).toBeInTheDocument()
  })
})
