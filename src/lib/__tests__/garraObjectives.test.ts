// Sprint 2 (DEC-UX2-08) : engagement hebdomadaire — objectifs affichés individuellement.
import { describe, it, expect } from 'vitest'
import { garraObjectives } from '../garra'
import type { GarraWeek } from '../garra'

const week = (items: GarraWeek['items'], rest = false): GarraWeek => ({ weekStart: '2026-12-07', weekEnd: '2026-12-13', items, score: rest ? null : 0, stepPercent: 25, complete: false, rest, remaining: [] })

describe('Objectifs hebdomadaires — règle initiale (4 × 25 %)', () => {
  const w = week([
    { key: 'sessions', label: 'Entraînements', done: 1, goal: 2 },
    { key: 'newTechniques', label: 'Nouvelles techniques', done: 1, goal: 1 },
    { key: 'consolidations', label: 'Consolidations', done: 0, goal: 1 },
  ])
  it('quatre objectifs distincts de 25 %, dans l’ordre validé', () => {
    const o = garraObjectives(w)
    expect(o.objectives.map((x) => [x.label, x.weight])).toEqual([
      ['Premier entraînement', 25], ['Deuxième entraînement', 25], ['Apprendre une nouvelle technique', 25], ['Consolider une technique connue', 25],
    ])
    expect(o.custom).toBe(false)
  })
  it('état de réalisation calculé automatiquement', () => {
    expect(garraObjectives(w).objectives.map((x) => x.done)).toEqual([true, false, true, false])
  })
})

describe('Objectifs personnalisés', () => {
  it('chaque objectif vaut 100 / nombre d’objectifs, explication fournie', () => {
    const o = garraObjectives(week([{ key: 'sessions', label: 'Entraînements', done: 3, goal: 3 }]))
    expect(o.custom).toBe(true)
    expect(o.objectives.map((x) => x.label)).toEqual(['Premier entraînement', 'Deuxième entraînement', 'Troisième entraînement'])
    expect(o.objectives.every((x) => Math.abs(x.weight - 100 / 3) < 0.01)).toBe(true)
    expect(o.explanation).toMatch(/3 objectifs.*environ 33 %/)
  })
  it('deux nouvelles techniques : « 2e nouvelle technique »', () => {
    const o = garraObjectives(week([{ key: 'newTechniques', label: 'Nouvelles techniques', done: 1, goal: 2 }]))
    expect(o.objectives.map((x) => x.label)).toEqual(['Apprendre une nouvelle technique', 'Apprendre une 2e nouvelle technique'])
    expect(o.objectives.map((x) => x.done)).toEqual([true, false])
  })
})
