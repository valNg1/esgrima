import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, experience } from '../../test/fixtures'

const db: Record<string, unknown[]> = {}
const insertRow = vi.fn()
const updateRow = vi.fn()
vi.mock('../../lib/api', () => ({
  listRows: (key: string) => Promise.resolve(db[key] ?? []),
  insertRow: (...a: unknown[]) => insertRow(...a),
  updateRow: (...a: unknown[]) => updateRow(...a),
  deleteRow: vi.fn(), deleteWhere: vi.fn(), uploadFile: vi.fn(), removeFile: vi.fn(), signedFileUrl: vi.fn().mockResolvedValue('https://s'),
}))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-05' }))

import Capsule from '../Capsule'

function renderCapsule(id = 'k') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  return render(
    <SessionContext.Provider value={value}>
      <MemoryRouter initialEntries={[`/capsule/${id}`]}>
        <Routes><Route path="/capsule/:id" element={<Capsule />} /></Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
}

beforeEach(() => {
  insertRow.mockReset()
  updateRow.mockReset()
  db.techniques = [
    tech({ id: 'a', name: 'Americana', code: 'ESG-T-0036', learned_on: '2026-12-03' }),
    tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', steps: 'Figure-quatre', original_note: '2. Kimura.' }),
  ]
  db.sessions = []
  db.experiences = [experience({ id: 'e1', technique_id: 'k', comment: 'bloqué en randori', feeling: 'difficulte' })]
  db.resources = []
  db.resourceLinks = []
})

describe('Capsule', () => {
  it('ouvre une capsule existante sur l’espace Technique, avec 4 espaces', async () => {
    renderCapsule()
    expect(await screen.findByRole('heading', { name: 'Kimura' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Technique', 'Ressources', 'Expériences', 'Progression'])
    expect(screen.getByText('Figure-quatre')).toBeInTheDocument()
    expect(screen.getByText('2. Kimura.')).toBeInTheDocument()
  })

  it('consigne une expérience : crée la séance du jour et l’enregistre', async () => {
    insertRow.mockImplementation((key: string, row: Record<string, unknown>) => Promise.resolve({ id: key === 'sessions' ? 's-new' : 'e-new', ...row }))
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: 'Expériences' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Randori' }))
    await userEvent.click(screen.getByRole('radio', { name: /réussi/i }))
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(insertRow).toHaveBeenNthCalledWith(1, 'sessions', { session_date: '2026-12-05', session_type: 'cours', technique_ids: ['k'] })
    expect(insertRow).toHaveBeenNthCalledWith(2, 'experiences', { technique_id: 'k', session_id: 's-new', experienced_on: '2026-12-05', context: 'randori', feeling: 'reussi', comment: null })
  })

  it('montre la progression de la capsule', async () => {
    renderCapsule()
    await userEvent.click(await screen.findByRole('tab', { name: 'Progression' }))
    expect(within(screen.getByRole('tabpanel')).getAllByText('bloqué en randori')).toHaveLength(2)
  })

  it('propose les capsules précédente et suivante', async () => {
    renderCapsule()
    expect(await screen.findByRole('link', { name: /précédente.*americana/i })).toHaveAttribute('href', '/capsule/a')
    expect(screen.queryByRole('link', { name: /suivante/i })).toBeNull()
  })

  it('capsule introuvable', async () => {
    renderCapsule('zzz')
    expect(await screen.findByText(/capsule introuvable/i)).toBeInTheDocument()
  })
})
