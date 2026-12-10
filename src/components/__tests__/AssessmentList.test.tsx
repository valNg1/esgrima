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
  it('une ligne par technique : trois axes du badge (Facilité, Efficacité, Expérience) et la Préférence (ESG-0065)', () => {
    setup()
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    expect(within(row('Technique 0')).getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(['Facilité', 'Efficacité', 'Expérience', 'Préférence'])
    expect(within(row('Technique 0')).getAllByRole('radio')).toHaveLength(20)
  })
  it('jalons 1 à 5 affichés sur chaque étoile', () => {
    setup()
    expect(star('Technique 0', 'Facilité', 5)).toHaveAccessibleName(/très facile/i)
    expect(star('Technique 0', 'Expérience', 5)).toHaveAccessibleName(/au moins 5 fois/i)
  })
  it('statut de chaque technique : badge, à renforcer, à compléter', () => {
    setup(undefined, { t0: { ease: 4, efficacy: 5, experience: 4 }, t1: { efficacy: 3 }, t2: { efficacy: 4 } })
    expect(row('Technique 0')).toHaveTextContent(/badge ✓/i)
    expect(row('Technique 1')).toHaveTextContent(/à renforcer · efficacité/i)
    expect(row('Technique 2')).toHaveTextContent(/à compléter · facilité, expérience/i)
  })
  it('le statut suit aussitôt une note enregistrée (badge dès le troisième axe à 4)', async () => {
    setup(undefined, { t0: { ease: 4, efficacy: 5 } })
    await userEvent.click(star('Technique 0', 'Expérience', 4))
    expect(await within(row('Technique 0')).findByText(/badge ✓/i)).toBeInTheDocument()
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
  it('filtres Toutes / À compléter / À renforcer / Badges', async () => {
    setup(undefined, { t0: { ease: 5, efficacy: 5, experience: 4 }, t1: { efficacy: 3 }, t2: { efficacy: 4 } })
    await userEvent.click(screen.getByRole('tab', { name: /à compléter/i }))
    expect(screen.getAllByRole('listitem')).toHaveLength(8)
    await userEvent.click(screen.getByRole('tab', { name: /à renforcer/i }))
    expect(screen.getAllByRole('listitem').map((l) => l.getAttribute('aria-label'))).toEqual(['Technique 1'])
    await userEvent.click(screen.getByRole('tab', { name: /badges/i }))
    expect(screen.getAllByRole('listitem').map((l) => l.getAttribute('aria-label'))).toEqual(['Technique 0'])
    await userEvent.click(screen.getByRole('tab', { name: /toutes/i }))
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
  })
  it('facilité et expérience notées indépendamment ; les anciennes notes restent visibles, hors calcul', async () => {
    const save = setup(undefined, { t3: { efficacy: 4, difficulty: 4, preference: 4 } })
    await userEvent.click(star('Technique 3', 'Facilité', 4))
    expect(save).toHaveBeenCalledWith('t3', { ease: 4 })
    await userEvent.click(star('Technique 3', 'Expérience', 5))
    expect(save).toHaveBeenCalledWith('t3', { experience: 5 })
    expect(row('Technique 3')).toHaveTextContent(/ancienne note conservée.*difficulté 4\/5/i)
    expect(row('Technique 3')).not.toHaveTextContent(/préférence 4\/5/i)
  })
  it('ESG-0065 : la préférence se note et s\'enregistre seule, sans changer le badge', async () => {
    const save = setup(undefined, { t1: { ease: 4, efficacy: 4, experience: 4 } })
    await userEvent.click(star('Technique 1', 'Préférence', 2))
    expect(save).toHaveBeenCalledWith('t1', { preference: 2 })
    expect(within(row('Technique 1')).getByText(/badge/i)).toBeInTheDocument()
  })
  it('ESG-0065 : la préférence conservée s\'affiche comme note courante', () => {
    setup(undefined, { t2: { preference: 5 } })
    expect(star('Technique 2', 'Préférence', 5)).toBeChecked()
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
    expect(screen.getByRole('radiogroup', { name: 'Facilité' })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Expérience' })).toBeInTheDocument()
    await userEvent.click(s('Efficacité', 4))
    expect(save).toHaveBeenCalledWith('k', { efficacy: 4 })
  })
  it('« Enregistrer » envoie les trois notes et confirme uniquement après réponse de la base', async () => {
    let resolve!: (a: Assessment) => void
    const saveAll = vi.fn(() => new Promise<Assessment>((r) => { resolve = r }))
    renderCompact(saveAll, { k: { ease: 2, efficacy: 4, experience: 5 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(saveAll).toHaveBeenCalledWith('k', { ease: 2, efficacy: 4, experience: 5 })
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
    expect(screen.getByRole('button', { name: /enregistrement/i })).toBeDisabled()
    await act(async () => resolve({ ease: 2, efficacy: 4, experience: 5 }))
    expect(screen.getByText('Évaluation enregistrée ✓')).toBeInTheDocument()
  })
  it('valeurs relues différentes de celles envoyées : pas de confirmation, message explicite', async () => {
    renderCompact(vi.fn().mockResolvedValue({ ease: null, efficacy: 4, experience: 5 }), { k: { ease: 2, efficacy: 4, experience: 5 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’a pas été confirmée/i)
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
  })
  it('échec : message explicite et « Réessayer » relance l’enregistrement', async () => {
    const saveAll = vi.fn().mockRejectedValueOnce(new Error('Réseau indisponible')).mockResolvedValueOnce({ ease: null, efficacy: 3, experience: null })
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
    renderCompact(vi.fn().mockResolvedValue({ ease: null, efficacy: 4, experience: null }), { k: { efficacy: 4 } })
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText('Évaluation enregistrée ✓')
    await userEvent.click(s('Expérience', 5))
    expect(screen.queryByText('Évaluation enregistrée ✓')).toBeNull()
  })
  it('liste du profil (non compacte) : pas de bouton, notation rapide inchangée', () => {
    render(<MemoryRouter><AssessmentList techniques={one} assessments={{}} save={vi.fn()} /></MemoryRouter>)
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull()
  })
})
