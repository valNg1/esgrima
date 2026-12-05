import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SessionRating from '../SessionRating'

describe('SessionRating — DEC-011', () => {
  it('note la séance en une touche', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<SessionRating rating={null} comment={null} onSave={onSave} />)
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(onSave).toHaveBeenCalledWith({ rating: 4 })
    expect(await screen.findByRole('status')).toHaveTextContent(/séance évaluée/i)
  })
  it('verbatim facultatif et dictable', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<SessionRating rating={3} comment={null} onSave={onSave} />)
    await userEvent.click(screen.getByRole('button', { name: /ajouter un mot/i }))
    const t = screen.getByLabelText(/ton ressenti sur la séance/i)
    expect(t).toHaveAttribute('lang', 'fr')
    await userEvent.type(t, 'Gros cardio')
    await userEvent.click(screen.getByRole('button', { name: /^valider$/i }))
    expect(onSave).toHaveBeenCalledWith({ rating_comment: 'Gros cardio' })
  })
  it('affiche l’évaluation existante et son verbatim', () => {
    render(<SessionRating rating={5} comment="Top" onSave={vi.fn()} />)
    expect(screen.getByRole('radio', { name: /5 étoiles/i })).toBeChecked()
    expect(screen.getByText(/top/i)).toBeInTheDocument()
  })
})
