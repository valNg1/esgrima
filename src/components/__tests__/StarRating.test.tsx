import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StarRating from '../StarRating'

describe('StarRating', () => {
  it('5 étoiles, une note en un clic', async () => {
    const onChange = vi.fn()
    render(<StarRating value={null} onChange={onChange} label="Ton ressenti" />)
    const stars = screen.getAllByRole('radio')
    expect(stars).toHaveLength(5)
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles.*réussi/i }))
    expect(onChange).toHaveBeenCalledWith(4)
  })
  it('affiche la valeur courante', () => {
    render(<StarRating value={3} onChange={() => {}} label="x" />)
    expect(screen.getByRole('radio', { name: /3 étoiles/i })).toBeChecked()
  })
  it('lecture seule : pas d’interaction, libellé accessible', () => {
    render(<StarRating value={5} readOnly label="Avis" />)
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByRole('img', { name: /5 sur 5/i })).toBeInTheDocument()
  })
})
