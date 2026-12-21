import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const db: Record<string, unknown[]> = {}
const insertRow = vi.fn().mockResolvedValue({})
const deleteRow = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({
  listRows: (k: string) => Promise.resolve(db[k] ?? []),
  insertRow: (...a: unknown[]) => insertRow(...a),
  deleteRow: (...a: unknown[]) => deleteRow(...a),
}))
import Inspiration from '../Inspiration'

beforeEach(() => {
  insertRow.mockClear()
  deleteRow.mockClear()
  db.followedChannels = [
    { id: 'c1', name: 'Rosie', platform: 'youtube', channel_path: '/@rosierollz', profile_url: null },
    { id: 'c2', name: 'Lea', platform: 'instagram', channel_path: null, profile_url: 'https://www.instagram.com/lea.bjj/' },
  ]
  db.followedVideos = [
    { id: 'v1', channel_id: 'c1', video_id: 'dQw4w9WgXcQ', title: 'Guard puller', platform: 'youtube', url: null },
    { id: 'v2', channel_id: 'c2', video_id: 'ig:CxYz123', title: 'Passage de garde', platform: 'instagram', url: 'https://www.instagram.com/reel/CxYz123/' },
    { id: 'v3', channel_id: 'c2', video_id: 'fb:123456789', title: 'Finition FB', platform: 'facebook', url: 'https://www.facebook.com/watch/?v=123456789' },
  ]
})

function renderPage() { render(<MemoryRouter><Inspiration /></MemoryRouter>) }

describe('Mes inspirations — YouTube, Facebook, Instagram', () => {
  it('le lien du combattant dépend de la plateforme', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: 'Ouvrir la chaîne YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/@rosierollz')
    expect(screen.getByRole('link', { name: 'Ouvrir le profil Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/lea.bjj/')
  })
  it('une vidéo YouTube garde sa vignette cliquable', async () => {
    renderPage()
    const link = (await screen.findByText('Guard puller')).closest('a')!
    expect(link).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  })
  it('une vidéo Instagram ou Facebook se lit dans la page, à la demande', async () => {
    renderPage()
    const card = (await screen.findByText('Passage de garde')).closest('li')!
    expect(card.querySelector('iframe')).toBeNull()
    await userEvent.click(within(card).getByRole('button', { name: /lire la vidéo/i }))
    expect(card.querySelector('iframe')).toHaveAttribute('src', 'https://www.instagram.com/reel/CxYz123/embed/')
    const fb = screen.getByText('Finition FB').closest('li')!
    await userEvent.click(within(fb).getByRole('button', { name: /lire la vidéo/i }))
    expect(fb.querySelector('iframe')?.getAttribute('src')).toContain('facebook.com/plugins/video.php')
    expect(within(fb).getByRole('link', { name: /ouvrir sur facebook/i })).toHaveAttribute('href', 'https://www.facebook.com/watch/?v=123456789')
  })
  it('suit un combattant via son profil Instagram', async () => {
    renderPage()
    await screen.findByText('Rosie')
    const form = screen.getByRole('heading', { name: 'Ajouter un combattant' }).closest('section')!
    await userEvent.type(within(form).getByLabelText('Nom'), 'Marcelo')
    await userEvent.type(within(form).getByLabelText(/chaîne ou profil/i), 'https://www.instagram.com/marcelogarcia/')
    await userEvent.click(within(form).getByRole('button', { name: 'Suivre' }))
    expect(insertRow).toHaveBeenCalledWith('followedChannels', { name: 'Marcelo', platform: 'instagram', channel_path: null, profile_url: 'https://www.instagram.com/marcelogarcia/' })
  })
  it('suit toujours une chaîne YouTube par son @identifiant', async () => {
    renderPage()
    await screen.findByText('Rosie')
    const form = screen.getByRole('heading', { name: 'Ajouter un combattant' }).closest('section')!
    await userEvent.type(within(form).getByLabelText('Nom'), 'Andre')
    await userEvent.type(within(form).getByLabelText(/chaîne ou profil/i), '@AndreGalvao')
    await userEvent.click(within(form).getByRole('button', { name: 'Suivre' }))
    expect(insertRow).toHaveBeenCalledWith('followedChannels', { name: 'Andre', platform: 'youtube', channel_path: '/@andregalvao', profile_url: null })
  })
  it('refuse un lien de combattant invalide sans rien enregistrer', async () => {
    renderPage()
    await screen.findByText('Rosie')
    const form = screen.getByRole('heading', { name: 'Ajouter un combattant' }).closest('section')!
    await userEvent.type(within(form).getByLabelText('Nom'), 'X')
    await userEvent.type(within(form).getByLabelText(/chaîne ou profil/i), 'https://evil.com/x')
    await userEvent.click(within(form).getByRole('button', { name: 'Suivre' }))
    expect(insertRow).not.toHaveBeenCalled()
    expect(await screen.findByRole('status')).toHaveTextContent(/YouTube.*Facebook.*Instagram/)
  })
  it('enregistre une vidéo Instagram avec sa plateforme et son URL', async () => {
    renderPage()
    const article = (await screen.findByText('Lea')).closest('article')!
    await userEvent.click(within(article).getByText('Ajouter une vidéo'))
    await userEvent.type(within(article).getByLabelText('Titre'), 'Sweep')
    await userEvent.type(within(article).getByLabelText(/lien de la vidéo/i), 'https://www.instagram.com/reel/NewCode9/?igsh=z')
    await userEvent.click(within(article).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).toHaveBeenCalledWith('followedVideos', { channel_id: 'c2', video_id: 'ig:NewCode9', title: 'Sweep', platform: 'instagram', url: 'https://www.instagram.com/reel/NewCode9/' })
  })
  it('enregistre une vidéo YouTube comme avant', async () => {
    renderPage()
    const article = (await screen.findByText('Rosie')).closest('article')!
    await userEvent.click(within(article).getByText('Ajouter une vidéo'))
    await userEvent.type(within(article).getByLabelText('Titre'), 'Armbar')
    await userEvent.type(within(article).getByLabelText(/lien de la vidéo/i), 'https://youtu.be/abcdEFGH123')
    await userEvent.click(within(article).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).toHaveBeenCalledWith('followedVideos', { channel_id: 'c1', video_id: 'abcdEFGH123', title: 'Armbar', platform: 'youtube', url: null })
  })
  it('refuse une vidéo déjà enregistrée', async () => {
    renderPage()
    const article = (await screen.findByText('Lea')).closest('article')!
    await userEvent.click(within(article).getByText('Ajouter une vidéo'))
    await userEvent.type(within(article).getByLabelText('Titre'), 'Doublon')
    await userEvent.type(within(article).getByLabelText(/lien de la vidéo/i), 'https://www.instagram.com/reel/CxYz123/')
    await userEvent.click(within(article).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).not.toHaveBeenCalled()
    expect(await screen.findByText(/déjà enregistrée/)).toBeInTheDocument()
  })
})

describe('Vidéos sans combattant', () => {
  function section() { return screen.getByRole('heading', { name: 'Ajouter une vidéo' }).closest('section')! }
  it('enregistre une vidéo Instagram sans combattant', async () => {
    renderPage()
    await screen.findByText('Rosie')
    await userEvent.type(within(section()).getByLabelText('Titre'), 'Drill du jour')
    await userEvent.type(within(section()).getByLabelText(/lien de la vidéo/i), 'https://www.instagram.com/reel/Solo123/')
    await userEvent.click(within(section()).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).toHaveBeenCalledWith('followedVideos', { channel_id: null, video_id: 'ig:Solo123', title: 'Drill du jour', platform: 'instagram', url: 'https://www.instagram.com/reel/Solo123/' })
  })
  it('enregistre une vidéo YouTube sans combattant', async () => {
    renderPage()
    await screen.findByText('Rosie')
    await userEvent.type(within(section()).getByLabelText('Titre'), 'Triangle')
    await userEvent.type(within(section()).getByLabelText(/lien de la vidéo/i), 'https://youtu.be/abcdEFGH123')
    await userEvent.click(within(section()).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).toHaveBeenCalledWith('followedVideos', { channel_id: null, video_id: 'abcdEFGH123', title: 'Triangle', platform: 'youtube', url: null })
  })
  it('refuse un lien invalide sans rien enregistrer', async () => {
    renderPage()
    await screen.findByText('Rosie')
    await userEvent.type(within(section()).getByLabelText('Titre'), 'X')
    await userEvent.type(within(section()).getByLabelText(/lien de la vidéo/i), 'https://vimeo.com/1')
    await userEvent.click(within(section()).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).not.toHaveBeenCalled()
    expect(await screen.findByRole('status')).toHaveTextContent(/YouTube, Facebook ou Instagram/)
  })
  it('affiche les vidéos libres, les lit et permet de les retirer', async () => {
    db.followedVideos = [
      { id: 'v9', channel_id: null, video_id: 'ig:Solo123', title: 'Drill du jour', platform: 'instagram', url: 'https://www.instagram.com/reel/Solo123/' },
      { id: 'v8', channel_id: null, video_id: 'dQw4w9WgXcQ', title: 'Triangle', platform: 'youtube', url: null },
    ]
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderPage()
    const list = (await screen.findByRole('region', { name: 'Mes vidéos' }))
    const card = within(list).getByText('Drill du jour').closest('li')!
    await userEvent.click(within(card).getByRole('button', { name: /lire la vidéo/i }))
    expect(card.querySelector('iframe')).toHaveAttribute('src', 'https://www.instagram.com/reel/Solo123/embed/')
    expect(within(list).getByText('Triangle').closest('a')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    await userEvent.click(within(card).getByRole('button', { name: /retirer/i }))
    expect(deleteRow).toHaveBeenCalledWith('followedVideos', 'v9')
  })
  it('refuse une vidéo libre déjà enregistrée', async () => {
    db.followedVideos = [{ id: 'v9', channel_id: null, video_id: 'ig:Solo123', title: 'Drill', platform: 'instagram', url: 'https://www.instagram.com/reel/Solo123/' }]
    renderPage()
    await screen.findByText('Rosie')
    await userEvent.type(within(section()).getByLabelText('Titre'), 'Doublon')
    await userEvent.type(within(section()).getByLabelText(/lien de la vidéo/i), 'https://www.instagram.com/reel/Solo123/')
    await userEvent.click(within(section()).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).not.toHaveBeenCalled()
    expect(await screen.findByText(/déjà enregistrée/)).toBeInTheDocument()
  })
  it('sans vidéo libre, la liste n’apparaît pas', async () => {
    renderPage()
    await screen.findByText('Rosie')
    expect(screen.queryByRole('region', { name: 'Mes vidéos' })).toBeNull()
  })
})

describe('Aide Facebook', () => {
  it('prévient quand le lien enregistré est un lien de partage Facebook', async () => {
    renderPage()
    await screen.findByText('Rosie')
    const section = screen.getByRole('heading', { name: 'Ajouter une vidéo' }).closest('section')!
    await userEvent.type(within(section).getByLabelText('Titre'), 'Reel')
    await userEvent.type(within(section).getByLabelText(/lien de la vidéo/i), 'https://www.facebook.com/share/r/1JzhTAApaA/')
    await userEvent.click(within(section).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(insertRow).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('status')).toHaveTextContent(/lien de partage Facebook.*adresse directe/i)
  })
  it('ne prévient pas pour un lien direct', async () => {
    renderPage()
    await screen.findByText('Rosie')
    const section = screen.getByRole('heading', { name: 'Ajouter une vidéo' }).closest('section')!
    await userEvent.type(within(section).getByLabelText('Titre'), 'Reel')
    await userEvent.type(within(section).getByLabelText(/lien de la vidéo/i), 'https://www.facebook.com/reel/987654321')
    await userEvent.click(within(section).getByRole('button', { name: 'Enregistrer la vidéo' }))
    expect(await screen.findByText('Vidéo ajoutée.')).toBeInTheDocument()
    expect(screen.getByRole('status')).not.toHaveTextContent(/partage/i)
  })
  it('le lecteur Facebook ouvert rappelle quoi faire si rien ne s’affiche', async () => {
    db.followedVideos = [{ id: 'v3', channel_id: null, video_id: 'fb:1JzhTAApaA', title: 'Reel partagé', platform: 'facebook', url: 'https://www.facebook.com/share/r/1JzhTAApaA/' }]
    renderPage()
    const card = (await screen.findByText('Reel partagé')).closest('li')!
    await userEvent.click(within(card).getByRole('button', { name: /lire la vidéo/i }))
    expect(card).toHaveTextContent(/si rien ne s’affiche/i)
    expect(card).toHaveTextContent(/adresse directe/i)
  })
})
