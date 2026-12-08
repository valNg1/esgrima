// Revue PO 07/12/2026 : bilan immédiat après l'enregistrement effectif d'une séance.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

let db: Record<string, unknown[]> = {}
const insertRow = vi.fn()
const saveSessionReport = vi.fn()
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1']), listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]),
  insertRow: (...a: unknown[]) => insertRow(...a), deleteRow: vi.fn(), updateRow: vi.fn(), saveSessionReport: (...args: unknown[]) => saveSessionReport(...args) }))
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer: vi.fn() }) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-16' }))
import Journal from '../Journal'

const renderJournal = () => {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/journal?nouvelle=1']}><Journal /></MemoryRouter></SessionContext.Provider>)
}

beforeEach(() => {
  insertRow.mockReset()
  saveSessionReport.mockReset()
  db = {
    techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'u1' })],
    sessions: [session({ id: 'old', owner_id: 'u1', session_date: '2026-12-08', duration_min: 600, created_at: '2026-12-08T20:00:00Z' })],
    experiences: [],
  }
})

describe('Bilan après enregistrement d’une séance', () => {
  it('confirmation après persistance, durée, durée et rythme sans XP, Terminer', async () => {
    let resolve!: (v: unknown) => void
    insertRow.mockImplementation(() => new Promise((r) => { resolve = r }))
    renderJournal()
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer la séance' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    const row = session({ id: 'new', owner_id: 'u1', session_date: '2026-12-16', duration_min: 90, created_at: '2026-12-16T19:00:00Z' })
    db.sessions = [...db.sessions, row]
    resolve(row)
    const d = await screen.findByRole('dialog', { name: 'Séance enregistrée' })
    expect(d).toHaveTextContent('1 h 30')
    expect(d).not.toHaveTextContent(/points gagnés|Encore .*points/i)
    expect(within(d).getByRole('button', { name: 'Raconter la séance' })).toBeVisible()
    expect(d).toHaveTextContent(/Cette semaine : 1 h 30 · 1 séance/)
    expect(d).toHaveTextContent(/Moyenne : 10 h \/ sem\./)
    expect(d).not.toHaveTextContent(/technique acquise|consolidation/i)
    await userEvent.click(within(d).getByRole('button', { name: 'Terminer' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('échec d’enregistrement : aucun bilan, message d’erreur', async () => {
    insertRow.mockRejectedValue(new Error('RLS refusée'))
    renderJournal()
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer la séance' }))
    expect(await screen.findByText(/RLS refusée/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('séance sans durée : durée « non renseignée »', async () => {
    insertRow.mockImplementation(async (_k: string, r: Record<string, unknown>) => session({ id: 'n', owner_id: 'u1', session_date: '2026-12-16', duration_min: r.duration_min as number | null }))
    renderJournal()
    await userEvent.clear(await screen.findByLabelText('Durée (min)'))
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }))
    const d = await screen.findByRole('dialog', { name: 'Séance enregistrée' })
    expect(d).toHaveTextContent('Durée non renseignée')
    expect(d).not.toHaveTextContent('point')
  })
  it('conserve le récit après un échec et affiche le bilan seulement après la sauvegarde du compte rendu', async () => {
    insertRow.mockResolvedValue(session({ id: 'new', owner_id: 'u1' }))
    const body = 'J’ai travaillé le contrôle latéral.'
    saveSessionReport.mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValueOnce({
      session_id: 'new', original_body: body, body, events: [], revision: 1,
    })
    renderJournal()
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer la séance' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Raconter la séance' }))
    await userEvent.type(screen.getByLabelText('Récit de séance'), body)
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer le compte rendu' }))
    expect(await screen.findByText('Réseau indisponible')).toBeInTheDocument()
    expect(screen.getByLabelText('Récit de séance')).toHaveValue(body)
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer le compte rendu' }))
    expect(await screen.findByRole('dialog', { name: 'Compte rendu enregistré' })).toHaveTextContent('Faits enregistrés')
    expect(saveSessionReport).toHaveBeenLastCalledWith('new', body, [], null)
  })
  it('premier entraînement : « Pas encore de référence »', async () => {
    db.sessions = []
    insertRow.mockResolvedValue(session({ id: 'n', owner_id: 'u1', session_date: '2026-12-16', duration_min: 60 }))
    renderJournal()
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer la séance' }))
    expect(await screen.findByRole('dialog', { name: 'Séance enregistrée' })).toHaveTextContent('Pas encore de référence')
  })
})
