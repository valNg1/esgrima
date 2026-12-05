import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExperienceRating from '../ExperienceRating'

beforeEach(() => localStorage.clear())

describe('ExperienceRating', () => {
  it('enregistre en un clic sur une étoile, détails masqués par défaut', async () => {
    const onCreate = vi.fn().mockResolvedValue('e1')
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={vi.fn()} />)
    expect(screen.getByRole('heading', { name: /comment s.est passé.*kimura/i })).toBeInTheDocument()
    expect(screen.queryByLabelText(/commentaire/i)).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: /2 étoiles/i }))
    expect(onCreate).toHaveBeenCalledWith({ rating: 2, feeling: 'difficulte', context: 'cours', experienced_on: '2026-12-05', comment: null })
    expect(await screen.findByRole('status')).toHaveTextContent(/enregistré/i)
  })

  it('détails optionnels après coup : contexte, commentaire dictable, date → mise à jour', async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={vi.fn().mockResolvedValue('e1')} onUpdate={onUpdate} />)
    await userEvent.click(screen.getByRole('radio', { name: /5 étoiles/i }))
    await userEvent.click(await screen.findByRole('button', { name: /ajouter un détail/i }))
    await userEvent.click(screen.getByRole('radio', { name: 'Randori' }))
    const c = screen.getByLabelText(/commentaire/i)
    expect(c).toHaveAttribute('lang', 'fr')
    await userEvent.type(c, 'Finie deux fois')
    await userEvent.click(screen.getByRole('button', { name: /^valider$/i }))
    expect(onUpdate).toHaveBeenCalledWith('e1', { context: 'randori', comment: 'Finie deux fois', experienced_on: '2026-12-05' })
  })

  it('mémorise le dernier contexte utilisé', async () => {
    localStorage.setItem('esgrima:lastContext', 'drill')
    const onCreate = vi.fn().mockResolvedValue('e1')
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={vi.fn()} />)
    await userEvent.click(screen.getByRole('radio', { name: /3 étoiles/i }))
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ context: 'drill', feeling: 'partiel' }))
  })

  it('affiche l’erreur et permet de réessayer', async () => {
    const onCreate = vi.fn().mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValue('e2')
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={vi.fn()} />)
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible')
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(onCreate).toHaveBeenCalledTimes(2)
  })
})
