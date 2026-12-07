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
