import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExperienceRating from '../ExperienceRating'

beforeEach(() => localStorage.clear())

const star = (group: string, n: number) => within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name: new RegExp(`^${n} étoile`) })
const eff = (n: number) => star('Efficacité', n)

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
    await userEvent.click(eff(2))
    expect(onCreate).toHaveBeenCalledWith({ efficacy: 2, feeling: 'difficulte', context: 'cours', experienced_on: '2026-12-05', comment: null })
    expect(await screen.findByRole('status')).toHaveTextContent(/enregistré/i)
  })

  it('DEC-012 : aucun contexte présélectionné, même après une expérience précédente', () => {
    localStorage.setItem('esgrima:lastContext', 'drill')
    setup()
    for (const name of ['Cours', 'Drill', 'Randori', 'Compétition']) expect(screen.getByRole('radio', { name })).not.toBeChecked()
  })

  it('DEC-012 : étoile d’abord → le contexte est demandé, l’enregistrement suit le choix', async () => {
    const { onCreate } = setup()
    await userEvent.click(eff(4))
    expect(onCreate).not.toHaveBeenCalled()
    expect(screen.getByText(/pas encore enregistrée : choisis le contexte/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Randori' }))
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ efficacy: 4, context: 'randori' }))
  })

  it('DT : changer d’avis sur les étoiles met à jour la même expérience', async () => {
    const { onCreate, onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(eff(2))
    await screen.findByRole('status')
    await userEvent.click(eff(4))
    expect(onCreate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith('e1', { efficacy: 4, feeling: 'reussi' })
  })

  it('changer le contexte après coup met à jour la même expérience', async () => {
    const { onCreate, onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Drill' }))
    await userEvent.click(eff(3))
    await screen.findByRole('status')
    await userEvent.click(screen.getByRole('radio', { name: 'Compétition' }))
    expect(onCreate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith('e1', { context: 'competition' })
  })

  it('détails optionnels : commentaire dictable, date → mise à jour', async () => {
    const { onUpdate } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(eff(5))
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
    await userEvent.click(eff(3))
    await userEvent.click(await screen.findByRole('button', { name: /nouvelle expérience/i }))
    expect(screen.getByRole('radio', { name: 'Drill' })).not.toBeChecked()
  })

  it('affiche l’erreur et permet de réessayer', async () => {
    const { onCreate } = setup(vi.fn().mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValue('e2'))
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(eff(4))
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible')
    await userEvent.click(eff(4))
    expect(onCreate).toHaveBeenCalledTimes(2)
  })

  it('ARB-01 : la note principale est l’efficacité, jamais une note générique', async () => {
    const { onCreate } = setup()
    expect(screen.getByRole('radiogroup', { name: 'Efficacité' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(eff(4))
    expect(onCreate.mock.calls[0][0]).not.toHaveProperty('rating')
    expect(await screen.findByRole('status')).toHaveTextContent(/efficace/i)
  })

  it('ARB-01 : difficulté et préférence, facultatives et indépendantes, sur la même expérience', async () => {
    const { onUpdate } = setup()
    expect(screen.queryByRole('radiogroup', { name: 'Difficulté' })).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(eff(5))
    await screen.findByRole('status')
    await userEvent.click(star('Difficulté', 3))
    expect(onUpdate).toHaveBeenCalledWith('e1', { difficulty: 3 })
    await userEvent.click(star('Préférence', 5))
    expect(onUpdate).toHaveBeenCalledWith('e1', { preference: 5 })
  })
})

describe('P0 07/12 — persistance visible', () => {
  it('étoile sans contexte : « pas encore enregistré » explicite, aucune confirmation', async () => {
    const onCreate = vi.fn().mockResolvedValue('e1')
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={vi.fn()} />)
    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoile/ }))
    expect(onCreate).not.toHaveBeenCalled()
    expect(screen.getByText(/pas encore enregistrée/i)).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('échec d’enregistrement : aucune confirmation, l’étoile revient à l’état précédent', async () => {
    const onCreate = vi.fn().mockRejectedValue(new Error('RLS'))
    render(<ExperienceRating techniqueName="Kimura" today="2026-12-05" onCreate={onCreate} onUpdate={vi.fn()} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoile/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('RLS')
    expect(screen.queryByRole('status')).toBeNull()
    expect(within(screen.getByRole('radiogroup', { name: 'Efficacité' })).getByRole('radio', { name: /^4 étoile/ })).not.toBeChecked()
  })
})
