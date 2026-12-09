import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech } from '../../test/fixtures'

const rows: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', category: 'Soumissions' })],
}
const insertRow = vi.fn()
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1']),
  listRows: (key: string) => Promise.resolve(rows[key] ?? []),
  insertRow: (...a: unknown[]) => insertRow(...a), updateRow: vi.fn(), deleteRow: vi.fn(),
}))
const offer = vi.fn().mockResolvedValue(undefined)
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer }) }))

import Library from '../Library'

function renderLib(path = '/bibliotheque') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'A' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Library /></MemoryRouter></SessionContext.Provider>)
}

describe('Library — vues', () => {
  it('RW-0002 (FCT-06) : le calendrier de la saison est supprimé, la liste des fiches s’ouvre directement', async () => {
    renderLib()
    expect(await screen.findByText('ESG-T-0037')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /calendrier/i })).toBeNull()
    expect(screen.queryByText(/calendrier de saison/i)).toBeNull()
  })
  it('un ancien lien ?vue=liste reste valide', async () => {
    renderLib('/bibliotheque?vue=liste')
    expect(await screen.findByText('ESG-T-0037')).toBeInTheDocument()
  })
  it('ouvre directement une fiche en vue liste via ?t=', async () => {
    renderLib('/bibliotheque?t=k')
    expect(await screen.findByRole('heading', { name: 'Kimura' })).toBeInTheDocument()
  })
  it('Presentes : une nouvelle capsule offre un cadeau', async () => {
    insertRow.mockImplementation((_k: string, row: Record<string, unknown>) => Promise.resolve(tech({ id: 'new', name: String(row.name) })))
    renderLib()
    await userEvent.click(await screen.findByRole('button', { name: /nouvelle technique/i }))
    await userEvent.type(screen.getByLabelText(/nom français/i), 'Armlock')
    await userEvent.click(screen.getByRole('button', { name: /^enregistrer/i }))
    expect(offer).toHaveBeenCalledWith('capsule:new')
  })
})
