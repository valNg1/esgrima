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
  assessments: [{ user_id: 'u1', technique_id: 'k', efficacy: 5, difficulty: null, preference: 4, updated_at: '2026-12-07T19:00:00Z' }],
}
const assessTechnique = vi.fn().mockResolvedValue({})
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), assessTechnique: (...a: unknown[]) => assessTechnique(...a) }))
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


describe('P0 07/12 — notation rapide dans Mon arsenal technique', () => {
  const renderPage = () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><BaggagePage /></MemoryRouter></SessionContext.Provider>)
  }
  it('une ligne par technique de la bibliothèque, notes persistées restituées', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /noter mes techniques/i })
    await within(box).findByRole('listitem', { name: 'Kimura' })
    expect(within(box).getAllByRole('listitem')).toHaveLength(3)
    const kim = within(box).getByRole('listitem', { name: 'Kimura' })
    expect(within(within(kim).getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^5 étoiles/ })).toBeChecked()
  })
  it('un clic écrit la note via la fonction atomique, confirmation après réponse', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /noter mes techniques/i })
    const tri = await within(box).findByRole('listitem', { name: 'Triangle' })
    await userEvent.click(within(within(tri).getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoiles/ }))
    expect(assessTechnique).toHaveBeenCalledWith('t', 'efficacy', 4)
    expect(await within(tri).findByText(/enregistré ✓/i)).toBeInTheDocument()
  })
})

describe('RW-0002 (FCT-06) — Arsenal simplifié et relié au profil', () => {
  const renderPage = () => {
    const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
    render(<SessionContext.Provider value={value}><MemoryRouter><BaggagePage /></MemoryRouter></SessionContext.Provider>)
  }
  it('« Premiers pas » et les niveaux de couverture ne sont plus affichés', async () => {
    renderPage()
    await screen.findByRole('region', { name: /noter mes techniques/i })
    expect(screen.queryByText(/premiers pas/i)).toBeNull()
    expect(screen.queryByRole('list', { name: /niveaux de couverture/i })).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: /mon arsenal technique/i })).toBeInTheDocument()
  })
  it('la section « Explorées et évaluées » est supprimée, les autres vues restent', async () => {
    renderPage()
    await screen.findByRole('region', { name: /noter mes techniques/i })
    expect(screen.queryByRole('tab', { name: /explorées et évaluées/i })).toBeNull()
    expect(screen.queryByText(/explorées et évaluées/i)).toBeNull()
    expect(screen.getByRole('tab', { name: /enseignées/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /pratiquées en séance/i })).toBeInTheDocument()
  })
  it('l’arsenal alimente le profil : badges, stripes, à renforcer, à compléter, lien vers le profil', async () => {
    renderPage()
    const link = await screen.findByTestId('arsenal-profile-link')
    expect(link).toHaveTextContent('0 badge · 0 stripe · 0 à renforcer · 1 à compléter')
    expect(link.closest('a') ?? link).toHaveAttribute('href', '/')
  })
  it('trois notes 4/5 sur une technique : badge aussitôt reflété ; une note 2 : à renforcer', async () => {
    renderPage()
    const box = await screen.findByRole('region', { name: /noter mes techniques/i })
    const tri = await within(box).findByRole('listitem', { name: 'Triangle' })
    for (const axis of ['Facilité', 'Efficacité', 'Expérience'])
      await userEvent.click(within(within(tri).getByRole('radiogroup', { name: axis })).getByRole('radio', { name: /^4 étoiles/ }))
    expect(await within(tri).findByText(/badge ✓/i)).toBeInTheDocument()
    expect(screen.getByTestId('arsenal-profile-link')).toHaveTextContent('1 badge · 0 stripe · 0 à renforcer · 1 à compléter')
    const kim = within(box).getByRole('listitem', { name: 'Kimura' })
    await userEvent.click(within(within(kim).getByRole('radiogroup', { name: 'Facilité' })).getByRole('radio', { name: /^2 étoiles/ }))
    expect(await within(kim).findByText(/à renforcer · facilité/i)).toBeInTheDocument()
    expect(screen.getByTestId('arsenal-profile-link')).toHaveTextContent('1 badge · 0 stripe · 1 à renforcer · 0 à compléter')
  })
})
