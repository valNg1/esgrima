import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { gift, giftEvent } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  giftCatalog: [gift({ id: 'g1', title: 'Oss', category: 'vocabulaire' }), gift({ id: 'g2', title: 'Le premier tatami', category: 'histoire' })],
  giftEvents: [giftEvent({ id: 'e1', gift_id: 'g1', opened_at: null, created_at: '2026-12-05T10:00:00Z' }), giftEvent({ id: 'e2', gift_id: 'g2', opened_at: '2026-12-04T10:00:00Z', created_at: '2026-12-04T09:00:00Z' })],
}
const openGift = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]), openGift: (...a: unknown[]) => openGift(...a) }))
import Presentes from '../Presentes'

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><Presentes /></MemoryRouter></SessionContext.Provider>)
}

describe('Presentes — mes cadeaux', () => {
  it('distingue clairement à découvrir et déjà ouverts', async () => {
    renderPage()
    const todo = (await screen.findByRole('heading', { name: /à découvrir \(1\)/i })).closest('section')!
    expect(todo).not.toHaveTextContent('Oss')
    expect(within(todo).getByRole('button', { name: /ouvrir le cadeau/i })).toBeInTheDocument()
    const opened = screen.getByRole('heading', { name: /déjà ouverts \(1\)/i }).closest('section')!
    expect(opened).toHaveTextContent('Le premier tatami')
  })
  it('ouvrir un cadeau gardé pour plus tard', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /ouvrir le cadeau/i }))
    expect(await screen.findByRole('dialog', { name: /oss/i })).toBeInTheDocument()
    expect(openGift).toHaveBeenCalledWith('e1')
  })
})
