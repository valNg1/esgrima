import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

const db: Record<string, unknown[]> = {}
const insertRow = vi.fn()
vi.mock('../../lib/api', () => ({
  fetchStaffIds: () => Promise.resolve(['u1']),
  listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]),
  insertRow: (...a: unknown[]) => insertRow(...a),
  deleteRow: vi.fn(), updateRow: vi.fn().mockResolvedValue({}),
}))
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer: vi.fn().mockResolvedValue(undefined) }) }))
import Journal from '../Journal'

beforeEach(() => {
  insertRow.mockReset()
  insertRow.mockImplementation((_k: string, row: object) => Promise.resolve({ id: 'new', owner_id: 'u1', created_at: '2026-12-22', ...row }))
  db.techniques = [tech({ id: 'k', name: 'Kimura' })]
  db.sessions = [session({ id: 's1', session_date: '2026-12-05', relaxation: 4 } as never)]
  db.experiences = []
})

function renderJournal() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/journal?nouvelle=1']}><Journal /></MemoryRouter></SessionContext.Provider>)
}

describe('Journal — Relâchement par séance', () => {
  it('champ facultatif : sans choix, la séance est enregistrée avec relaxation null', async () => {
    renderJournal()
    await screen.findByText(/nouvelle séance/i, { selector: 'h2, h3, div, p' }).catch(() => null)
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer la séance' }))
    expect(insertRow).toHaveBeenCalledWith('sessions', expect.objectContaining({ relaxation: null }))
  })
  it('enregistre la note de relâchement choisie de 1 à 5', async () => {
    renderJournal()
    await userEvent.selectOptions(await screen.findByLabelText(/relâchement/i), '4')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }))
    expect(insertRow).toHaveBeenCalledWith('sessions', expect.objectContaining({ relaxation: 4 }))
  })
  it('affiche le relâchement d’une séance dans l’historique', async () => {
    renderJournal()
    expect(await screen.findByText('relâchement 4/5')).toBeInTheDocument()
  })
})
