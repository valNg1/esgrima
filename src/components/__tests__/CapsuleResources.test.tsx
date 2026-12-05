import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CapsuleResources, { type CapsuleResourcesProps } from '../CapsuleResources'
import { resource } from '../../test/fixtures'

function setup(over: Partial<CapsuleResourcesProps> = {}) {
  const props: CapsuleResourcesProps = {
    techniqueName: 'Kimura',
    searchUrl: 'https://www.youtube.com/results?search_query=Kimura%20BJJ',
    linked: [],
    attachable: [],
    onAddLink: vi.fn().mockResolvedValue(undefined),
    onAddNote: vi.fn().mockResolvedValue(undefined),
    onUploadFile: vi.fn().mockResolvedValue(undefined),
    onAttach: vi.fn().mockResolvedValue(undefined),
    onUnlink: vi.fn().mockResolvedValue(undefined),
    onDelete: vi.fn().mockResolvedValue(undefined),
    getFileUrl: vi.fn().mockResolvedValue('https://signed/x'),
    ...over,
  }
  render(<CapsuleResources {...props} />)
  return props
}

beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true))

describe('CapsuleResources', () => {
  it('état vide : propose la recherche YouTube', () => {
    setup()
    expect(screen.getByRole('link', { name: /chercher sur youtube/i })).toHaveAttribute('href', expect.stringContaining('Kimura'))
  })

  it('ajoute un lien YouTube et refuse une URL invalide', async () => {
    const p = setup()
    await userEvent.type(screen.getByLabelText(/lien vidéo/i), 'pas une url')
    await userEvent.click(screen.getByRole('button', { name: /ajouter le lien/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/lien/i)
    expect(p.onAddLink).not.toHaveBeenCalled()
    await userEvent.clear(screen.getByLabelText(/lien vidéo/i))
    await userEvent.type(screen.getByLabelText(/lien vidéo/i), 'https://youtu.be/abcdEFGH123')
    await userEvent.click(screen.getByRole('button', { name: /ajouter le lien/i }))
    expect(p.onAddLink).toHaveBeenCalledWith('https://youtu.be/abcdEFGH123')
  })

  it('importe une photo et refuse une vidéo', async () => {
    const p = setup()
    const user = userEvent.setup({ applyAccept: false })
    const input = screen.getByLabelText(/photo, pdf ou note/i)
    await user.upload(input, new File(['x'], 'clip.mp4', { type: 'video/mp4' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/lien/i)
    expect(p.onUploadFile).not.toHaveBeenCalled()
    const photo = new File(['x'], 'garde.jpg', { type: 'image/jpeg' })
    await user.upload(input, photo)
    expect(p.onUploadFile).toHaveBeenCalledWith(photo, 'photo')
  })

  it('ajoute une note', async () => {
    const p = setup()
    await userEvent.type(screen.getByLabelText(/note personnelle/i), 'Garder les coudes serrés')
    await userEvent.click(screen.getByRole('button', { name: /ajouter la note/i }))
    expect(p.onAddNote).toHaveBeenCalledWith('Garder les coudes serrés')
  })

  it('affiche les ressources liées, lecteur YouTube intégré, retrait et suppression', async () => {
    const p = setup({ linked: [resource({ id: 'v', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo' }), resource({ id: 'n', kind: 'note', url: null, note_text: 'Coudes serrés' })] })
    expect(screen.getByTitle(/démo/i)).toHaveAttribute('src', expect.stringContaining('youtube-nocookie'))
    expect(screen.getByText('Coudes serrés')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /retirer de cette capsule/i })[0])
    expect(p.onUnlink).toHaveBeenCalledWith('v')
    await userEvent.click(screen.getAllByRole('button', { name: /supprimer définitivement/i })[1])
    expect(p.onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'n' }))
  })

  it('associe une ressource existante sans la dupliquer', async () => {
    const p = setup({ attachable: [resource({ id: 'r9', title: 'Article Kimura' })] })
    await userEvent.selectOptions(screen.getByLabelText(/mes ressources/i), 'r9')
    await userEvent.click(screen.getByRole('button', { name: /associer/i }))
    expect(p.onAttach).toHaveBeenCalledWith('r9')
  })
})
