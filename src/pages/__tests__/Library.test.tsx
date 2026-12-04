import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech } from '../../test/fixtures'

const rows: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', category: 'Soumissions' })],
}
vi.mock('../../lib/api', () => ({
  listRows: (key: string) => Promise.resolve(rows[key] ?? []),
  insertRow: vi.fn(), updateRow: vi.fn(), deleteRow: vi.fn(),
}))

import Library from '../Library'

function renderLib(path = '/bibliotheque') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'A' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Library /></MemoryRouter></SessionContext.Provider>)
}

describe('Library — vues', () => {
  it('ouvre par défaut le calendrier de saison', async () => {
    renderLib()
    expect(await screen.findByRole('button', { name: /case 1.*kimura/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /calendrier/i })).toHaveAttribute('aria-selected', 'true')
  })
  it('bascule vers la liste et conserve les fiches', async () => {
    renderLib()
    await userEvent.click(await screen.findByRole('tab', { name: /liste/i }))
    expect(await screen.findByText('ESG-T-0037')).toBeInTheDocument()
  })
  it('ouvre directement une fiche en vue liste via ?t=', async () => {
    renderLib('/bibliotheque?t=k')
    expect(await screen.findByRole('heading', { name: 'Kimura' })).toBeInTheDocument()
  })
})
