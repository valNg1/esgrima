import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SessionHours from '../SessionHours'

describe('SessionHours — confirmer ses heures lors de l’évaluation', () => {
  it('durée absente : choix rapide 1 h / 1 h 30 / 2 h', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<SessionHours minutes={null} onSave={onSave} />)
    expect(screen.getByText(/combien de temps/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '1 h 30' }))
    expect(onSave).toHaveBeenCalledWith(90)
  })
  it('durée connue : affichée et modifiable', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<SessionHours minutes={120} onSave={onSave} />)
    expect(screen.getByText('2 h')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /modifier la durée/i }))
    const input = screen.getByLabelText(/durée en minutes/i)
    await userEvent.clear(input)
    await userEvent.type(input, '75')
    await userEvent.click(screen.getByRole('button', { name: /valider/i }))
    expect(onSave).toHaveBeenCalledWith(75)
  })
  it('refuse une durée invalide', async () => {
    const onSave = vi.fn()
    render(<SessionHours minutes={60} onSave={onSave} />)
    await userEvent.click(screen.getByRole('button', { name: /modifier la durée/i }))
    const input = screen.getByLabelText(/durée en minutes/i)
    await userEvent.clear(input)
    await userEvent.type(input, '900')
    await userEvent.click(screen.getByRole('button', { name: /valider/i }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
