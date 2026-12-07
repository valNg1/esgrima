import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience, session } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' }), tech({ id: 't', name: 'Triangle', owner_id: 'prof' }), tech({ id: 'o', name: 'Omoplata', owner_id: 'prof' })],
  experiences: [experience({ id: '1', technique_id: 'k', rating: 4, experienced_on: '2026-11-10' })],
  sessions: [
    session({ id: 'imp', session_date: '2026-10-02', duration_min: 90, notes: 'Import Excel', technique_ids: ['k', 't'] }),
    session({ id: 'x', session_date: '2026-10-02', duration_min: 90, owner_id: 'autre', technique_ids: ['o'] }),
  ],
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-07' }))
import BaggagePage from '../BaggagePage'

describe('Bagage — capsules pratiquées en séance (imports compris)', () => {
  it('liste les capsules des séances du Journal non encore évaluées, sans leur attribuer de note', async () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><BaggagePage /></MemoryRouter></SessionContext.Provider>)
    const tab = await screen.findByRole('tab', { name: /pratiquées en séance · 1/i })
    await userEvent.click(tab)
    const gallery = screen.getByRole('list', { name: /galerie/i })
    expect(within(gallery).getByText('Triangle')).toBeInTheDocument()
    expect(within(gallery).queryByText('Kimura')).toBeNull()
    expect(within(gallery).queryByText('Omoplata')).toBeNull()
  })
})
