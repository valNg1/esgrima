import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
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
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve(db[k] ?? []), insertRow: vi.fn(), deleteRow: vi.fn() }))
import Journal from '../Journal'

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
})
