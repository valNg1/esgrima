// P0 07/12 : notation rapide depuis le profil — une ligne par technique, cinq étoiles cliquables.
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AssessmentList, { type Assessment } from '../AssessmentList'
import { tech } from '../../test/fixtures'

const techniques = Array.from({ length: 10 }, (_, i) => tech({ id: `t${i}`, name: `Technique ${i}` }))
const row = (name: string) => screen.getByRole('listitem', { name })
const star = (name: string, group: string, n: number) => within(within(row(name)).getByRole('radiogroup', { name: group })).getByRole('radio', { name: new RegExp(`^${n} étoile`) })

function setup(save = vi.fn().mockResolvedValue(undefined), initial: Record<string, Assessment> = {}) {
  render(<MemoryRouter><AssessmentList techniques={techniques} assessments={initial} save={save} /></MemoryRouter>)
  return save
}

describe('Liste de notation', () => {
  it('une ligne par technique avec cinq étoiles d’efficacité', () => {
    setup()
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    expect(within(row('Technique 0')).getAllByRole('radio')).toHaveLength(5)
  })
  it('un clic = sauvegarde ; confirmation seulement après persistance', async () => {
    let resolve!: () => void
    const save = setup(vi.fn(() => new Promise<void>((r) => { resolve = r })))
    await userEvent.click(star('Technique 0', 'Efficacité', 4))
    expect(save).toHaveBeenCalledWith('t0', { efficacy: 4 })
    expect(within(row('Technique 0')).getByText(/enregistrement/i)).toBeInTheDocument()
    expect(within(row('Technique 0')).queryByText(/enregistré ✓/i)).toBeNull()
    await act(async () => resolve())
    expect(within(row('Technique 0')).getByText(/enregistré ✓/i)).toBeInTheDocument()
  })
  it('dix techniques notées à la suite sans quitter la liste', async () => {
    const save = setup()
    for (let i = 0; i < 10; i++) await userEvent.click(star(`Technique ${i}`, 'Efficacité', 3))
    expect(save).toHaveBeenCalledTimes(10)
    expect(screen.getAllByText(/enregistré ✓/i)).toHaveLength(10)
  })
  it('erreur : message, étoiles revenues à l’état persistant, aucune confirmation', async () => {
    setup(vi.fn().mockRejectedValue(new Error('Réseau indisponible')), { t1: { efficacy: 2 } })
    await userEvent.click(star('Technique 1', 'Efficacité', 5))
    expect(await within(row('Technique 1')).findByRole('alert')).toHaveTextContent('Réseau indisponible')
    expect(star('Technique 1', 'Efficacité', 2)).toBeChecked()
    expect(within(row('Technique 1')).queryByText(/enregistré ✓/i)).toBeNull()
  })
  it('modifications rapides : la dernière note gagne, une réponse tardive ne l’écrase pas', async () => {
    const resolvers: (() => void)[] = []
    const save = setup(vi.fn(() => new Promise<void>((r) => resolvers.push(r))))
    await userEvent.click(star('Technique 2', 'Efficacité', 2))
    await userEvent.click(star('Technique 2', 'Efficacité', 5))
    expect(save).toHaveBeenLastCalledWith('t2', { efficacy: 5 })
    await act(async () => resolvers[1]())
    await act(async () => resolvers[0]())
    expect(star('Technique 2', 'Efficacité', 5)).toBeChecked()
    expect(within(row('Technique 2')).getByText(/enregistré ✓/i)).toBeInTheDocument()
  })
  it('filtres Toutes / À évaluer / Efficacité confirmée', async () => {
    setup(undefined, { t0: { efficacy: 5 }, t1: { efficacy: 3 }, t2: { efficacy: 4 } })
    await userEvent.click(screen.getByRole('tab', { name: /à évaluer/i }))
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
    await userEvent.click(screen.getByRole('tab', { name: /efficacité confirmée/i }))
    expect(screen.getAllByRole('listitem').map((l) => l.getAttribute('aria-label'))).toEqual(['Technique 0', 'Technique 2'])
    await userEvent.click(screen.getByRole('tab', { name: /toutes/i }))
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
  })
  it('difficulté et préférence conservées, notées indépendamment', async () => {
    const save = setup()
    await userEvent.click(within(row('Technique 3')).getByRole('button', { name: /difficulté et préférence/i }))
    await userEvent.click(star('Technique 3', 'Difficulté', 4))
    expect(save).toHaveBeenCalledWith('t3', { difficulty: 4 })
    await userEvent.click(star('Technique 3', 'Préférence', 5))
    expect(save).toHaveBeenCalledWith('t3', { preference: 5 })
  })
  it('lien vers la fiche technique', () => {
    setup()
    expect(within(row('Technique 4')).getByRole('link', { name: 'Technique 4' })).toHaveAttribute('href', '/capsule/t4')
  })

})

describe('ESG-0055 — bouton « Enregistrer » sur la fiche (mode compact)', () => {
  const one = [tech({ id: 'k', name: 'Kimura' })]
  const renderCompact = (saveAll: (id: string, a: Assessment) => Promise<Assessment>, initial: Record<string, Assessment> = {}, save = vi.fn().mockResolvedValue(undefined)) => {
    render(<MemoryRouter><AssessmentList compact techniques={one} assessments={initial} save={save} saveAll={saveAll} /></MemoryRouter>)
    return save
  }
  const s = (group: string, n: number) => within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name: new RegExp(`^${n} étoile`) })

  it('les trois notes sont visibles d’emblée ; la sauvegarde automatique reste active', async () => {
    const save = renderCompact(vi.fn())
    expect(screen.getByRole('radiogroup', { name: 'Difficulté' })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Préférence' })).toBeInTheDocument()
    await userEvent.click(s('Efficacité', 4))
    expect(save).toHaveBeenCalledWith('k', { efficacy: 4 })
  })
  it('« Enregistrer » envoie les trois notes et confirme uniquement après réponse de la base', async () => {
    let resolve!: (a: Assessment) => void
    const saveAll = vi.fn(() => new Promise<Assessment>((r) => { resolve = r }))
    renderCompact(saveAll, { k: { efficacy: 4, difficulty: 2, preference: 5 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(saveAll).toHaveBeenCalledWith('k', { efficacy: 4, difficulty: 2, preference: 5 })
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
    expect(screen.getByRole('button', { name: /enregistrement/i })).toBeDisabled()
    await act(async () => resolve({ efficacy: 4, difficulty: 2, preference: 5 }))
    expect(screen.getByText('Évaluation enregistrée ✓')).toBeInTheDocument()
  })
  it('valeurs relues différentes de celles envoyées : pas de confirmation, message explicite', async () => {
    renderCompact(vi.fn().mockResolvedValue({ efficacy: 4, difficulty: null, preference: 5 }), { k: { efficacy: 4, difficulty: 2, preference: 5 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’a pas été confirmée/i)
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
  })
  it('échec : message explicite et « Réessayer » relance l’enregistrement', async () => {
    const saveAll = vi.fn().mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValueOnce({ efficacy: 3, difficulty: null, preference: null })
    renderCompact(saveAll, { k: { efficacy: 3 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible')
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(saveAll).toHaveBeenCalledTimes(2)
    expect(await screen.findByText('Évaluation enregistrée ✓')).toBeInTheDocument()
  })
  it('aucune note : bouton désactivé', () => {
    renderCompact(vi.fn())
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
  })
  it('une nouvelle note après confirmation retire la confirmation', async () => {
    renderCompact(vi.fn().mockResolvedValue({ efficacy: 4, difficulty: null, preference: null }), { k: { efficacy: 4 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText('Évaluation enregistrée ✓')
    await userEvent.click(s('Préférence', 5))
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
  })
  it('liste du profil (non compacte) : pas de bouton, notation rapide inchangée', () => {
    render(<MemoryRouter><AssessmentList techniques={one} assessments={{}} save={vi.fn()} /></MemoryRouter>)
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull()
  })
})
