import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import CapsuleProgress from '../CapsuleProgress'
import { experience } from '../../test/fixtures'

describe('CapsuleProgress', () => {
  it('invite à consigner quand il n’y a rien', () => {
    render(<CapsuleProgress experiences={[]} />)
    expect(screen.getByText(/aucune expérience/i)).toBeInTheDocument()
  })
  it('affiche le bilan factuel, la dernière difficulté et l’historique, sans score', () => {
    render(<CapsuleProgress experiences={[
      experience({ id: '1', technique_id: 't', feeling: 'reussi', experienced_on: '2026-12-01', context: 'drill' }),
      experience({ id: '2', technique_id: 't', feeling: 'difficulte', experienced_on: '2026-12-03', context: 'randori', comment: 'il retire le bras' }),
    ]} />)
    expect(screen.getByText(/2 expériences/i)).toBeInTheDocument()
    expect(screen.getByText(/dernière difficulté/i).closest('section')).toHaveTextContent('il retire le bras')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText(/score|%/i)).toBeNull()
  })
})
