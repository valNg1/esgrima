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

import ProgressionPage from '../ProgressionPage'
import ConquistasPage from '../ConquistasPage'

function renderAs(ui: React.ReactNode) {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter>{ui}</MemoryRouter></SessionContext.Provider>)
}

describe('Comprendre ma progression', () => {
  it('le parcours complet de Contender à Champion : points, équivalences et repères JJB indicatifs (revue PO 07/12)', async () => {
    renderAs(<ProgressionPage />)
    const path = await screen.findByRole('list', { name: /parcours martial/i })
    const items = within(path).getAllByRole('listitem')
    expect(items).toHaveLength(6)
    expect(items[0]).toHaveTextContent('Contender')
    expect(items[5]).toHaveTextContent('Champion')
    expect(items[2]).toHaveTextContent(/Bleue/)
    expect(items[2]).toHaveTextContent(/7 500 points/)
    expect(items[2]).toHaveTextContent(/750 h/)
    expect(items[2]).toHaveTextContent(/75 techniques/)
    expect(items[2]).toHaveTextContent(/450 h \+ 30 techniques/)
    expect(items[2]).not.toHaveTextContent(/minimum/i)
  })
  it('explique XP, Garra, Conquistas, Chief of Staff, hypothèse horaire, absence de grade officiel', async () => {
    renderAs(<ProgressionPage />)
    await screen.findByRole('list', { name: /parcours martial/i })
    for (const h of [/philosophie/i, /comment gagner des points d’expérience/i, /statut, engagement et accomplissements/i, /recommandations de progression/i, /volumes horaires/i]) expect(screen.getByRole('heading', { name: h })).toBeInTheDocument()
    expect(screen.getByText(/3 entraînements de 1 h 30/)).toBeInTheDocument()
    expect(screen.getAllByText(/aucun grade officiel/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/professeur reste seul responsable/i)).toBeInTheDocument()
  })
  it('passage de statut : capital de points uniquement, vingt barrettes documentées', async () => {
    renderAs(<ProgressionPage />)
    const box = await screen.findByRole('region', { name: /statuts et barrettes/i })
    expect(box).toHaveTextContent(/uniquement du capital de points/i)
    const table = within(box).getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(6)
    expect(table).toHaveTextContent(/Prelim.*9 200.*10 900.*12 600.*14 300/)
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
