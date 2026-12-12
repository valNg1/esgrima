import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session, experience } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura' }), tech({ id: 't', name: 'Triangle' })],
  sessions: [session({ id: 's1', session_date: '2026-12-05', technique_ids: ['k', 't'] })],
  experiences: [
    experience({ id: '1', technique_id: 'k', session_id: 's1', feeling: 'reussi', context: 'randori', comment: 'finie deux fois' }),
    experience({ id: '2', technique_id: 't', session_id: 's1', feeling: 'difficulte', context: 'drill' }),
  ],
}
const updateRow = vi.fn().mockResolvedValue({})
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['u1']), listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]), insertRow: vi.fn(), deleteRow: vi.fn(), updateRow: (...a: unknown[]) => updateRow(...a) }))
const offer = vi.fn().mockResolvedValue(undefined)
vi.mock('../../components/GiftProvider', () => ({ useGifts: () => ({ offer }) }))
import Journal from '../Journal'

function renderJournal() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><Journal /></MemoryRouter></SessionContext.Provider>)
}

describe('Journal — expériences par séance', () => {
  it('rattache plusieurs techniques et leurs expériences à la même séance', async () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Journal /></MemoryRouter></SessionContext.Provider>)
    const list = await screen.findByRole('list', { name: /expériences de la séance/i })
    expect(list).toHaveTextContent('Kimura')
    expect(list).toHaveTextContent('finie deux fois')
    expect(list).toHaveTextContent('Triangle')
    expect(screen.getAllByRole('link', { name: /kimura/i })[0]).toHaveAttribute('href', '/capsule/k')
  })
  it('DEC-011 : première évaluation de la séance → enregistrée + un cadeau', async () => {
    renderJournal()
    const box = await screen.findByRole('group', { name: /évaluer la séance/i })
    await userEvent.click(within(box).getByRole('radio', { name: /4 étoiles/i }))
    expect(updateRow).toHaveBeenCalledWith('sessions', 's1', { rating: 4, rated_at: expect.any(String) })
    expect(offer).toHaveBeenCalledWith('session_rating:s1')
  })
  it('DEC-011 : modifier une évaluation existante → aucun nouveau cadeau', async () => {
    db.sessions = [session({ id: 's2', session_date: '2026-12-04', rating: 2 })]
    offer.mockClear()
    renderJournal()
    const box = await screen.findByRole('group', { name: /évaluer la séance/i })
    expect(within(box).getByRole('radio', { name: /2 étoiles/i })).toBeChecked()
    await userEvent.click(within(box).getByRole('radio', { name: /5 étoiles/i }))
    expect(updateRow).toHaveBeenCalledWith('sessions', 's2', { rating: 5, rated_at: expect.any(String) })
    expect(offer).not.toHaveBeenCalled()
  })
})

describe('Sprint UX — heures personnelles depuis le journal', () => {
  it('renseigner la durée d’une séance lors de son évaluation', async () => {
    db.sessions = [session({ id: 's3', session_date: '2026-12-04', duration_min: null })]
    updateRow.mockClear()
    renderJournal()
    const box = await screen.findByRole('group', { name: /durée de la séance/i })
    await userEvent.click(within(box).getByRole('button', { name: '2 h' }))
    expect(updateRow).toHaveBeenCalledWith('sessions', 's3', { duration_min: 120 })
  })
  it('lien direct : ancre par séance et ?nouvelle=1 ouvre le formulaire', async () => {
    db.sessions = [session({ id: 's4', session_date: '2026-12-04' })]
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
    const { container } = render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={['/journal?nouvelle=1']}><Journal /></MemoryRouter></SessionContext.Provider>)
    expect(await screen.findByRole('button', { name: /enregistrer la séance/i })).toBeInTheDocument()
    await screen.findByRole('group', { name: /durée de la séance/i })
    expect(container.querySelector('#seance-s4')).not.toBeNull()
  })
})

describe('Pré-UAT PO 12/12 — l’onglet Entraînement porte Mon profil d’entraînement', () => {
  it('profil d’entraînement en tête, sans bloc de rythme ni statistiques redondants ; enregistrer, historique et modification conservés', async () => {
    localStorage.clear()
    renderJournal()
    expect(await screen.findByRole('region', { name: 'Mon profil d’entraînement' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { name: 'Mon profil d’entraînement' })).toHaveLength(1)
    expect(screen.queryByRole('region', { name: 'Mon rythme d’entraînement' })).toBeNull()
    expect(screen.queryByText('Heures de tapis')).toBeNull()
    expect(screen.getByRole('button', { name: /nouvelle séance/i })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Ajouter un compte rendu' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: /historique des 8 dernières semaines/i })).toBeInTheDocument()
  })
})
