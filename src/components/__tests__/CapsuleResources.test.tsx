import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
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
    onRate: vi.fn().mockResolvedValue(undefined),
    getFileUrl: vi.fn().mockResolvedValue('https://signed/x'),
    ...over,
  }
  render(<CapsuleResources {...props} />)
  return props
}

beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true))

async function openAdd(kind: RegExp) {
  await userEvent.click(screen.getByRole('button', { name: /^\+ ajouter/i }))
  await userEvent.click(screen.getByRole('button', { name: kind }))
}

describe('CapsuleResources', () => {
  it('état vide : invite à ajouter et propose la recherche YouTube', () => {
    setup()
    expect(screen.getByRole('link', { name: /chercher sur youtube/i })).toHaveAttribute('href', expect.stringContaining('Kimura'))
    expect(screen.getByRole('button', { name: /^\+ ajouter/i })).toBeInTheDocument()
  })

  it('ESG-011 : accepte un lien collé depuis le partage YouTube (texte + lien)', async () => {
    const p = setup()
    await openAdd(/vidéo ou lien/i)
    await userEvent.click(screen.getByLabelText(/lien vidéo/i))
    await userEvent.paste('Kimura from side control 🔥 https://youtu.be/abcdEFGH123?si=XyZ')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer le lien/i }))
    expect(p.onAddLink).toHaveBeenCalledWith('https://youtu.be/abcdEFGH123?si=XyZ')
    expect(await screen.findByRole('status')).toHaveTextContent(/vidéo ajoutée/i)
  })

  it('ESG-011 : erreur visible juste sous le champ, rien n’est envoyé', async () => {
    const p = setup()
    await openAdd(/vidéo ou lien/i)
    await userEvent.type(screen.getByLabelText(/lien vidéo/i), 'pas de lien ici')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer le lien/i }))
    const sheet = screen.getByRole('dialog', { name: /ajouter/i })
    expect(within(sheet).getByRole('alert')).toHaveTextContent(/aucun lien/i)
    expect(p.onAddLink).not.toHaveBeenCalled()
  })

  it('ESG-011 : en cas d’échec serveur, le lien reste saisi et l’erreur est affichée', async () => {
    const p = setup({ onAddLink: vi.fn().mockRejectedValue(new Error('JWT expired')) })
    await openAdd(/vidéo ou lien/i)
    await userEvent.type(screen.getByLabelText(/lien vidéo/i), 'https://youtu.be/abcdEFGH123')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer le lien/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('JWT expired')
    expect(screen.getByLabelText(/lien vidéo/i)).toHaveValue('https://youtu.be/abcdEFGH123')
    expect(p.onAddLink).toHaveBeenCalled()
  })

  it('importe une photo, refuse une vidéo', async () => {
    const p = setup()
    const user = userEvent.setup({ applyAccept: false })
    await openAdd(/photo, pdf/i)
    const input = screen.getByLabelText(/photo, pdf ou note/i)
    await user.upload(input, new File(['x'], 'clip.mp4', { type: 'video/mp4' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/lien/i)
    const photo = new File(['x'], 'garde.jpg', { type: 'image/jpeg' })
    await user.upload(input, photo)
    expect(p.onUploadFile).toHaveBeenCalledWith(photo, 'photo')
  })

  it('ajoute une note', async () => {
    const p = setup()
    await openAdd(/note/i)
    await userEvent.type(screen.getByLabelText(/note personnelle/i), 'Garder les coudes serrés')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer la note/i }))
    expect(p.onAddNote).toHaveBeenCalledWith('Garder les coudes serrés')
  })

  it('associe une ressource existante sans la dupliquer', async () => {
    const p = setup({ attachable: [resource({ id: 'r9', title: 'Article Kimura' })] })
    await openAdd(/mes ressources/i)
    await userEvent.click(screen.getByRole('button', { name: /article kimura/i }))
    expect(p.onAttach).toHaveBeenCalledWith('r9')
  })

  it('ESG-013 : évalue une vidéo en un clic, avis facultatif, modifiable', async () => {
    const p = setup({ linked: [resource({ id: 'v', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo' })] })
    expect(screen.getByTitle(/démo/i)).toHaveAttribute('src', expect.stringContaining('youtube-nocookie'))
    await userEvent.click(screen.getByRole('radio', { name: /4 étoiles/i }))
    expect(p.onRate).toHaveBeenCalledWith('v', 4, null)
    await userEvent.click(screen.getByRole('button', { name: /ajouter un avis/i }))
    await userEvent.type(screen.getByLabelText(/ton avis sur la vidéo/i), 'Très clair')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer l.avis/i }))
    expect(p.onRate).toHaveBeenLastCalledWith('v', 4, 'Très clair')
  })

  it('affiche l’évaluation existante lors de la consultation', () => {
    setup({ linked: [resource({ id: 'v', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123', title: 'Démo', rating: 5, rating_comment: 'Top' })] })
    expect(screen.getByRole('radio', { name: /5 étoiles/i })).toBeChecked()
    expect(screen.getByText('« Top »')).toBeInTheDocument()
  })

  it('retire de la capsule ou supprime via le menu de la carte', async () => {
    const p = setup({ linked: [resource({ id: 'n', kind: 'note', url: null, note_text: 'Coudes serrés' })] })
    await userEvent.click(screen.getByRole('button', { name: /options.*coudes serrés/i }))
    await userEvent.click(screen.getByRole('button', { name: /retirer de cette technique/i }))
    expect(p.onUnlink).toHaveBeenCalledWith('n')
    await userEvent.click(screen.getByRole('button', { name: /options.*coudes serrés/i }))
    await userEvent.click(screen.getByRole('button', { name: /supprimer définitivement/i }))
    expect(p.onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'n' }))
  })
})
