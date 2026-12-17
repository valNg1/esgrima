import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProfileAvatar from '../ProfileAvatar'
import FighterAvatar from '../FighterAvatar'

const state = vi.hoisted(() => ({ rows: [] as { avatar_morphotype: string | null }[], error: null as string | null }))
const saveAvatarMorphotype = vi.hoisted(() => vi.fn())
vi.mock('../../lib/api', () => ({ saveAvatarMorphotype, listRows: vi.fn(async () => state.rows) }))
vi.mock('../../hooks/useRows', async () => {
  const React = await import('react')
  return { useRows: () => {
    const [rows, setRows] = React.useState(state.rows)
    return { rows, setRows, loading: false, error: state.error, reload: async () => {} }
  } }
})

beforeEach(() => { state.rows = []; state.error = null; saveAvatarMorphotype.mockReset().mockResolvedValue(undefined) })
const src = (name: string) => screen.getByRole('img', { name }).getAttribute('src')

describe('FighterAvatar', () => {
  it('affiche le portrait du morphotype et du statut', () => {
    render(<FighterAvatar morphotype="F2" statusIndex={5} base="/a" label="Avatar F2" />)
    expect(src('Avatar F2')).toBe('/a/f2-champion.webp')
  })
  it('donnée absente ou invalide : silhouette neutre, sans image', () => {
    const { container } = render(<><FighterAvatar morphotype={null} statusIndex={0} label="vide" /><FighterAvatar morphotype="Z9" statusIndex={0} label="vide2" /></>)
    expect(container.querySelectorAll('img')).toHaveLength(0)
    expect(screen.getAllByRole('img', { hidden: false }).length).toBe(2)
  })
  it('image introuvable (erreur de chargement) : bascule sur la silhouette', () => {
    const { container } = render(<FighterAvatar morphotype="M1" statusIndex={2} base="/a" label="Avatar M1" />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('img', { name: 'Avatar M1' })).toBeInTheDocument()
  })
})

describe('ProfileAvatar — sélection du morphotype dans le profil', () => {
  it('sans choix enregistré : invite à choisir, aucun morphotype présélectionné', () => {
    render(<ProfileAvatar statusIndex={0} />)
    expect(screen.getByText(/choisis ton morphotype/i)).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(7)
    screen.getAllByRole('radio').forEach((r) => expect(r).not.toBeChecked())
  })
  it('affiche le choix enregistré et suit le statut réel', () => {
    state.rows = [{ avatar_morphotype: 'M3' }]
    const { rerender } = render(<ProfileAvatar statusIndex={1} />)
    expect(screen.getByRole('radio', { name: /M3/ })).toBeChecked()
    expect(src('Mon avatar M3, statut Prospect')).toMatch(/m3-prospect\.webp$/)
    rerender(<ProfileAvatar statusIndex={4} />)
    expect(src('Mon avatar M3, statut Top Contender')).toMatch(/m3-topcontender\.webp$/)
  })
  it('choisir un morphotype l’enregistre puis met à jour le portrait', async () => {
    render(<ProfileAvatar statusIndex={2} />)
    await userEvent.click(screen.getByRole('radio', { name: /F1/ }))
    await waitFor(() => expect(saveAvatarMorphotype).toHaveBeenCalledWith('F1'))
    expect(await screen.findByRole('status')).toHaveTextContent(/enregistré/i)
    expect(src('Mon avatar F1, statut Prelim')).toMatch(/f1-prelim\.webp$/)
  })
  it('échec d’enregistrement : message d’erreur et choix précédent conservé', async () => {
    state.rows = [{ avatar_morphotype: 'M2' }]
    saveAvatarMorphotype.mockRejectedValue(new Error('RLS refusée'))
    render(<ProfileAvatar statusIndex={0} />)
    await userEvent.click(screen.getByRole('radio', { name: /F3/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('RLS refusée')
    expect(screen.getByRole('radio', { name: /M2/ })).toBeChecked()
  })
  it('lecture impossible : sélection désactivée avec message', () => {
    state.error = 'indisponible'
    render(<ProfileAvatar statusIndex={0} />)
    screen.getAllByRole('radio').forEach((r) => expect(r).toBeDisabled())
    expect(screen.getByRole('status')).toHaveTextContent('indisponible')
  })
  it('aperçu de l’évolution : six statuts, le statut réel est indiqué, sans XP ni points', () => {
    state.rows = [{ avatar_morphotype: 'M1' }]
    render(<ProfileAvatar statusIndex={3} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    expect(screen.getByText('Statut actuel')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/\bXP\b/)
  })
})
