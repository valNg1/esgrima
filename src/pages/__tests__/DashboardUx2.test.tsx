// ESG — Sprint 1 UX 2.0 : accueil (AC-05, sémantique). Écrit avant l'implémentation.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, session } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' })],
  sessions: [session({ id: 's1', session_date: '2026-12-01', duration_min: 90 })],
}
vi.mock('../../lib/api', () => ({ fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), saveWeeklyHours: vi.fn(), saveProgressSnapshot: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-06' }))

import Dashboard from '../Dashboard'

function renderDash() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><Dashboard /></MemoryRouter></SessionContext.Provider>)
}
beforeEach(() => localStorage.clear())

describe('Accueil — Sprint 1 UX 2.0', () => {
  it('AC-05 : « Enregistrer un entraînement » ouvre le formulaire existant en un clic', async () => {
    renderDash()
    const cta = await screen.findByRole('link', { name: 'Enregistrer un entraînement' })
    expect(cta).toHaveAttribute('href', '/journal?nouvelle=1')
  })
  it('blocs renommés en français', async () => {
    renderDash()
    expect(await screen.findByRole('region', { name: 'Mon profil de combattant' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Mon jeu' })).toBeInTheDocument()
    for (const moved of ['Ma progression', 'Mes inspirations', /mon profil d’entraînement/i, /à toi de jouer/i]) expect(screen.queryByRole('region', { name: moved })).toBeNull()
  })
  it('aucun libellé portugais non technique ni « XP » affiché', async () => {
    const { container } = renderDash()
    await screen.findByRole('region', { name: 'Mon profil de combattant' })
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/Minha|Jornada|Garra|Conquista|Bora|Treinar|Cada treino|Obrigado/i)
    expect(text).not.toMatch(/\bXP\b/)
    expect(text).not.toMatch(/points d’expérience/i)
  })
})
