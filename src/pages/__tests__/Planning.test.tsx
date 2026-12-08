import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Planning, { CLUB_PLANNING_URL } from '../Planning'

describe('Planning du club — source officielle Infinity Combat', () => {
  it('intègre la page officielle du club, sans ressaisie', () => {
    render(<MemoryRouter><Planning /></MemoryRouter>)
    expect(CLUB_PLANNING_URL).toBe('https://infinitycombat.fr/planning/')
    const frame = screen.getByTitle(/planning officiel infinity combat/i)
    expect(frame.tagName).toBe('IFRAME')
    expect(frame).toHaveAttribute('src', CLUB_PLANNING_URL)
  })
  it('lien direct vers le planning officiel (secours si l’intégration est bloquée)', () => {
    render(<MemoryRouter><Planning /></MemoryRouter>)
    const link = screen.getByRole('link', { name: /ouvrir le planning officiel/i })
    expect(link).toHaveAttribute('href', CLUB_PLANNING_URL)
    expect(link).toHaveAttribute('target', '_blank')
  })
  it('aucune réservation ni horaire saisi dans Esgrima', () => {
    render(<MemoryRouter><Planning /></MemoryRouter>)
    expect(screen.queryByRole('button', { name: /réserv/i })).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})
