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

describe('Journal — repères pour noter le relâchement', () => {
  it('la note reste vide par défaut et les repères 1, 3 et 5 figurent dans la liste', async () => {
    renderJournal()
    const select = await screen.findByLabelText(/relâchement/i) as HTMLSelectElement
    expect(select.value).toBe('')
    const labels = Array.from(select.options).map((o) => o.textContent)
    expect(labels).toEqual(['Non noté', '1 · crispé en continu', '2', '3 · relâché par moments', '4', '5 · relâché, tension ciblée'])
  })
  it('le guide est replié par défaut, indicatif, et décrit les repères et les trois questions', async () => {
    renderJournal()
    await screen.findByLabelText(/relâchement/i)
    const guide = screen.getByText('Comment noter le relâchement ?').closest('details')!
    expect(guide).not.toHaveAttribute('open')
    expect(guide).toHaveTextContent(/repères indicatifs/i)
    expect(guide).toHaveTextContent(/1 : crispé en continu/)
    expect(guide).toHaveTextContent(/3 : relâché par moments/)
    expect(guide).toHaveTextContent(/5 : relâché/)
    expect(guide).toHaveTextContent('Ai-je forcé pour compenser la technique ?')
    expect(guide).toHaveTextContent('Ma respiration est-elle restée régulière ?')
    expect(guide).toHaveTextContent('Ai-je tendu seulement pour projeter ou finir ?')
    expect(guide).toHaveTextContent(/c’est toi qui choisis la note/i)
  })
  it('ouvrir le guide ne choisit aucune note et n’enregistre rien', async () => {
    renderJournal()
    const select = await screen.findByLabelText(/relâchement/i) as HTMLSelectElement
    await userEvent.click(screen.getByText('Comment noter le relâchement ?'))
    expect(select.value).toBe('')
    expect(insertRow).not.toHaveBeenCalled()
  })
  it('choisir une note enregistre toujours la valeur numérique', async () => {
    renderJournal()
    await userEvent.selectOptions(await screen.findByLabelText(/relâchement/i), '5')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }))
    expect(insertRow).toHaveBeenCalledWith('sessions', expect.objectContaining({ relaxation: 5 }))
  })
})
