// RW-0001 (FCT-01) / RW-0002 (FCT-06), ordre DT du 09/12 : le profil se nourrit des notes d'efficacité.
import { describe, expect, it } from 'vitest'
import type { TechniqueAssessment } from '../../types'
import type { SessionReport } from '../sessionReport'
import { combatStyle, progressTile, reinforcementOverview, strengthsFromAssessments } from '../profileInsights'

const note = (technique_id: string, efficacy: number | null, preference: number | null = null) =>
  ({ user_id: 'u1', technique_id, efficacy, difficulty: null, preference, updated_at: '2026-12-09' }) as TechniqueAssessment
const techniques = [
  { id: 'a', name: 'Armlock', category: 'Soumissions' },
  { id: 'b', name: 'Berimbolo', category: 'Gardes' },
  { id: 'c', name: 'Kimura', category: 'Soumissions' },
  { id: 'd', name: 'Double leg', category: null },
  { id: 'e', name: 'Écrasement', category: 'Passages' },
]
function report(id: string, technique_id: string, attempts: number | null): SessionReport {
  return { session_id: id, body: '', original_body: '', revision: 1,
    events: [{ id, technique_id, context: 'opposition', outcome: 'success', relative_grade: 'equal', attempts, successes: 0 }] }
}

describe('Mes forces : techniques notées 4 ou 5 en efficacité', () => {
  it('retient 4 et 5, exclut 1 à 3 et l’absence de note, trie par note puis par nom', () => {
    const list = strengthsFromAssessments([note('a', 4), note('b', 5), note('c', 5), note('d', 3), note('e', null)], techniques)
    expect(list.map((t) => [t.name, t.efficacy])).toEqual([['Berimbolo', 5], ['Kimura', 5], ['Armlock', 4]])
  })
  it('la préférence n’est pas une note d’efficacité', () => {
    expect(strengthsFromAssessments([note('a', null, 5)], techniques)).toEqual([])
  })
  it('ignore les notes d’une technique absente de l’arsenal', () => {
    expect(strengthsFromAssessments([note('zz', 5)], techniques)).toEqual([])
  })
})

describe('Techniques à renforcer : notes 1 à 3 et plus de trois tentatives confirmées', () => {
  it('garde le critère validé et signale les techniques notées qui attendent des tentatives', () => {
    const o = reinforcementOverview([report('1', 'a', 4), report('2', 'c', 2)], [note('a', 2), note('c', 3), note('b', 5)], techniques)
    expect(o.items.map((t) => [t.name, t.count])).toEqual([['Armlock', 4]])
    expect(o.waiting.map((t) => [t.name, t.count])).toEqual([['Kimura', 2]])
  })
  it('trois tentatives ne suffisent pas, quatre suffisent', () => {
    expect(reinforcementOverview([report('1', 'a', 3)], [note('a', 1)], techniques).items).toEqual([])
    expect(reinforcementOverview([report('1', 'a', 4)], [note('a', 1)], techniques).items).toHaveLength(1)
  })
  it('sans note ni compte rendu : listes vides', () => {
    expect(reinforcementOverview([], [], techniques)).toEqual({ items: [], waiting: [] })
  })
})

describe('Mon style de combat : familles des techniques fortes', () => {
  it('compte les familles des forces, ignore celles sans famille, trois au plus', () => {
    const forces = strengthsFromAssessments([note('a', 5), note('c', 4), note('b', 4), note('d', 5)], techniques)
    expect(combatStyle(forces)).toEqual([{ family: 'Soumissions', count: 2 }, { family: 'Gardes', count: 1 }])
  })
  it('aucune force : aucun style inventé', () => {
    expect(combatStyle([])).toEqual([])
  })
})

describe('Panneau Ma progression', () => {
  it('affiche les heures et stripes restants avant le prochain statut', () => {
    expect(progressTile({ next: { name: 'Prospect' }, remainingHours: 97, remainingStripes: 2 })).toEqual({ value: '97 h', detail: '2 stripes', label: 'Vers Prospect' })
    expect(progressTile({ next: { name: 'Prelim' }, remainingHours: 0.5, remainingStripes: 1 }).detail).toBe('1 stripe')
  })
  it('statut maximal atteint', () => {
    expect(progressTile({ next: undefined, remainingHours: 0, remainingStripes: 0 })).toEqual({ value: 'Max', detail: '', label: 'Statut atteint' })
  })
})
