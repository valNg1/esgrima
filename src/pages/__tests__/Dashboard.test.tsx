import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura' }), tech({ id: 't', name: 'Triangle' })],
  experiences: [
    experience({ id: '1', technique_id: 'k', feeling: 'reussi', experienced_on: '2026-12-04', comment: 'propre' }),
    experience({ id: '2', technique_id: 't', feeling: 'difficulte', experienced_on: '2026-12-03', comment: 'angle trop fermé' }),
  ],
}
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve(db[k] ?? []) }))

import Dashboard from '../Dashboard'

describe('Dashboard — expériences', () => {
  it('affiche les dernières expériences et difficultés, avec lien vers la capsule', async () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
    const recent = (await screen.findByRole('heading', { name: /dernières expériences/i })).closest('section')!
    expect(recent).toHaveTextContent('Kimura')
    const hard = screen.getByRole('heading', { name: /difficultés récentes/i }).closest('section')!
    expect(hard).toHaveTextContent('angle trop fermé')
    expect(screen.getAllByRole('link', { name: /triangle/i })[0]).toHaveAttribute('href', '/capsule/t')
  })
})
