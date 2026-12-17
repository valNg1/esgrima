import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import AvatarPilot from '../AvatarPilot'
import { RANKS } from '../../lib/rank'

describe('AvatarPilot — M1 sur les six statuts', () => {
  it('affiche les six statuts existants dans l’ordre, avec leur nom', () => {
    render(<AvatarPilot />)
    const items = screen.getAllByRole('listitem')
    expect(items.map((li) => within(li).getByRole('heading', { level: 2 }).textContent)).toEqual(RANKS.map((r) => r.name))
  })
  it('chaque statut a un avatar nommé, sans XP ni donnée fictive', () => {
    render(<AvatarPilot />)
    for (const r of RANKS) expect(screen.getByRole('img', { name: `Avatar M1, statut ${r.name}` })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/\bXP\b/)
  })
  it('indique que c’est une proposition graphique soumise à validation PO', () => {
    render(<AvatarPilot />)
    expect(screen.getByText(/validation du PO/i)).toBeInTheDocument()
  })
})
