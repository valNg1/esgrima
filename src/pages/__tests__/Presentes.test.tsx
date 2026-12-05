import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { gift, giftEvent } from '../../test/fixtures'

const db: Record<string, unknown[]> = {}
const openGift = vi.fn().mockResolvedValue(undefined)
const setGiftFavorite = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({
  listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]),
  openGift: (...a: unknown[]) => openGift(...a),
  setGiftFavorite: (...a: unknown[]) => setGiftFavorite(...a),
}))
import Presentes from '../Presentes'

beforeEach(() => {
  db.giftCatalog = [gift({ id: 'g1', title: 'Oss', category: 'vocabulaire' }), gift({ id: 'g2', title: 'Le premier tatami', category: 'histoire' }), gift({ id: 'g3', title: 'Avantage', category: 'arbitrage' })]
  db.giftEvents = [
    giftEvent({ id: 'e1', gift_id: 'g1', opened_at: null }),
    giftEvent({ id: 'e2', gift_id: 'g2', opened_at: '2026-12-04T10:00:00Z' }),
    giftEvent({ id: 'e3', gift_id: 'g3', opened_at: '2026-12-03T10:00:00Z' }),
  ]
  db.giftMarks = [{ owner_id: 'u1', gift_id: 'g3', favorite: true, viewed_at: null }]
  openGift.mockClear(); setGiftFavorite.mockClear()
})

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><Presentes /></MemoryRouter></SessionContext.Provider>)
}

describe('Presentes — collection personnelle', () => {
  it('distingue clairement à découvrir et déjà ouverts (cartes)', async () => {
    renderPage()
    const todo = (await screen.findByRole('heading', { name: /à découvrir \(1\)/i })).closest('section')!
    expect(todo).not.toHaveTextContent('Oss')
    expect(within(todo).getByRole('button', { name: /ouvrir le cadeau/i })).toBeInTheDocument()
    const opened = screen.getByRole('heading', { name: /déjà ouverts \(2\)/i }).closest('section')!
    expect(opened).toHaveTextContent('Le premier tatami')
    expect(screen.queryByRole('table')).toBeNull()
  })
  it('ouvrir un cadeau gardé pour plus tard', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /ouvrir le cadeau/i }))
    expect(await screen.findByRole('dialog', { name: /oss/i })).toBeInTheDocument()
    expect(openGift).toHaveBeenCalledWith('e1')
  })
  it('DEC-008 : filtre par catégorie', async () => {
    renderPage()
    await userEvent.click((await screen.findAllByRole('button', { name: /histoire du jjb/i })).find((b) => b.hasAttribute('aria-pressed'))!)
    const opened = screen.getByRole('heading', { name: /déjà ouverts/i }).closest('section')!
    expect(opened).toHaveTextContent('Le premier tatami')
    expect(opened).not.toHaveTextContent('Avantage')
  })
  it('DEC-008 : favoris — marquer et retrouver', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /ajouter « le premier tatami » aux favoris/i }))
    expect(setGiftFavorite).toHaveBeenCalledWith('g2', true)
    await userEvent.click(screen.getByRole('button', { name: /mes favoris/i }))
    const opened = screen.getByRole('heading', { name: /déjà ouverts/i }).closest('section')!
    expect(opened).toHaveTextContent('Avantage')
    expect(opened).toHaveTextContent('Le premier tatami')
    await userEvent.click(within(opened).getByRole('button', { name: /retirer « avantage » des favoris/i }))
    expect(setGiftFavorite).toHaveBeenCalledWith('g3', false)
  })
})
