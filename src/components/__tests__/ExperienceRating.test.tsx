import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExperienceRating from '../ExperienceRating'

beforeEach(() => localStorage.clear())

function setup(onCreate = vi.fn().mockResolvedValue('e1'), onUpdate = vi.fn().mockResolvedValue(undefined)) {
  render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={onUpdate} />)
  return { onCreate, onUpdate }
}

describe('ExperienceRating', () => {
  it('contexte puis étoile : enregistré en deux touches, détails masqués', async () => {
    const { onCreate } = setup()
    expect(screen.getByRole('heading', { name: /comment s.est passé.*kimura/i })).toBeInTheDocument()
    expect(screen.queryByLabelText(/commentaire/i)).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(screen.getByRole('radio', { name: /2 étoiles/i }))
    expect(onCreate).toHaveBeenCalledWith({ rating: 2, feeling: 'difficulte', context: 'cours', experienced_on: '2026-12-05', comment: null })
    expect(await screen.findByRole('status')).toHaveTextContent(/enregistré/i)
  })

  it('DEC-012 : aucun contexte présélectionné, même après une expérience précédente', () => {
    localStorage.setItem('esgrima:lastContext', 'drill')
    setup()
    for (const name of ['Cours', 'Drill', 'Randori', 'Compétition']) expect(screen.getByRole('radio', { name })).not.toBeChecked()
  })

  it('DEC-012 : étoile d’abord → le contexte est demandé, l’enregistrement suit le choix', async () => {
    const { onCreate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(onCreate).not.toHaveBeenCalled()
    expect(screen.getByText(/dans quel contexte/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Randori' }))
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ rating: 4, context: 'randori' }))
  })

  it('DT : changer d’avis sur les étoiles met à jour la même expérience', async () => {
    const { onCreate, onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(screen.getByRole('radio', { name: /2 étoiles/i }))
    await screen.findByRole('status')
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(onCreate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith('e1', { rating: 4, feeling: 'reussi' })
  })

  it('changer le contexte après coup met à jour la même expérience', async () => {
    const { onCreate, onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Drill' }))
    await userEvent.click(screen.getByRole('radio', { name: /3 étoiles/i }))
    await screen.findByRole('status')
    await userEvent.click(screen.getByRole('radio', { name: 'Compétition' }))
    expect(onCreate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith('e1', { context: 'competition' })
  })

  it('détails optionnels : commentaire dictable, date → mise à jour', async () => {
    const { onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(screen.getByRole('radio', { name: /5 étoiles/i }))
    await userEvent.click(await screen.findByRole('button', { name: /ajouter un détail/i }))
    const c = screen.getByLabelText(/commentaire/i)
    expect(c).toHaveAttribute('lang', 'fr')
    await userEvent.type(c, 'Finie deux fois')
    await userEvent.click(screen.getByRole('button', { name: /^valider$/i }))
    expect(onUpdate).toHaveBeenLastCalledWith('e1', { context: 'cours', comment: 'Finie deux fois', experienced_on: '2026-12-05' })
  })

  it('« Nouvelle expérience » repart sans contexte', async () => {
    setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Drill' }))
    await userEvent.click(screen.getByRole('radio', { name: /3 étoiles/i }))
    await userEvent.click(await screen.findByRole('button', { name: /nouvelle expérience/i }))
    expect(screen.getByRole('radio', { name: 'Drill' })).not.toBeChecked()
  })

  it('affiche l’erreur et permet de réessayer', async () => {
    const { onCreate } = setup(vi.fn().mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValue('e2'))
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible')
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(onCreate).toHaveBeenCalledTimes(2)
  })
})
