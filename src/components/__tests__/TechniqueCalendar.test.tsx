import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TechniqueCalendar from '../TechniqueCalendar'
import { tech } from '../../test/fixtures'

const list = [
  tech({ id: 'a', name: 'Americana', code: 'ESG-T-0036', learned_on: '2026-12-03', category: 'Soumissions', steps: 'Figure-quatre', original_note: '1. Americana.' }),
  tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', category: 'Soumissions', name_en: 'Kimura' }),
]

function setup(onAddResource = vi.fn().mockResolvedValue(undefined)) {
  render(<TechniqueCalendar techniques={list} today="2026-12-04" onAddResource={onAddResource} onOpenSheet={() => {}} />)
  return onAddResource
}

describe('TechniqueCalendar', () => {
  it('affiche une case numérotée par technique, regroupée par mois', () => {
    setup()
    expect(screen.getByRole('heading', { name: /décembre 2026/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /case 1.*americana/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /case 2.*kimura/i })).toBeInTheDocument()
  })

  it("ouvre l'explication au clic et ferme avec Échap", async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: /case 1.*americana/i }))
    const dialog = screen.getByRole('dialog', { name: /americana/i })
    expect(within(dialog).getByText('Figure-quatre')).toBeInTheDocument()
    expect(within(dialog).getByText('1. Americana.')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('navigue vers la case suivante', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: /case 1.*americana/i }))
    await userEvent.click(screen.getByRole('button', { name: /case suivante/i }))
    expect(screen.getByRole('dialog', { name: /kimura/i })).toBeInTheDocument()
  })

  it('propose une recherche YouTube sans vidéo et permet d’ajouter une ressource', async () => {
    const onAdd = setup()
    await userEvent.click(screen.getByRole('button', { name: /case 2.*kimura/i }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('link', { name: /chercher sur youtube/i })).toHaveAttribute('href', expect.stringContaining('Kimura'))
    await userEvent.type(within(dialog).getByLabelText(/lien de la vidéo/i), 'https://youtu.be/abcdEFGH123')
    await userEvent.click(within(dialog).getByRole('button', { name: /ajouter/i }))
    expect(onAdd).toHaveBeenCalledWith('k', { title: '', url: 'https://youtu.be/abcdEFGH123' })
  })

  it('refuse une URL invalide', async () => {
    const onAdd = setup()
    await userEvent.click(screen.getByRole('button', { name: /case 2.*kimura/i }))
    await userEvent.type(screen.getByLabelText(/lien de la vidéo/i), 'pas-une-url')
    await userEvent.click(screen.getByRole('button', { name: /ajouter/i }))
    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/lien http/i)
  })

  it('intègre le lecteur quand une vidéo YouTube est liée', async () => {
    render(<TechniqueCalendar techniques={[tech({ id: 'v', name: 'Triangle', learned_on: '2026-11-13', video_url: 'https://youtu.be/abcdEFGH123' })]} today="2026-12-04" onAddResource={vi.fn()} onOpenSheet={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: /case 1.*triangle/i }))
    expect(screen.getByTitle(/vidéo : triangle/i)).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abcdEFGH123')
  })
})

describe('TechniqueCalendar — mois vides', () => {
  it('regroupe les mois consécutifs sans technique sur une seule ligne', () => {
    render(<TechniqueCalendar techniques={list} today="2026-12-04" onAddResource={vi.fn()} onOpenSheet={() => {}} />)
    expect(screen.getByText(/septembre 2026 – novembre 2026 : aucune nouvelle technique/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /octobre 2026/i })).toBeNull()
  })
})
