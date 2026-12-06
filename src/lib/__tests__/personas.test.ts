import { describe, it, expect } from 'vitest'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS, levelFor, PERSONA_CONFIG } from '../personas'

describe('Personas ESGRIMA — seuils configurables', () => {
  it('5 niveaux d’intensité aux seuils PO (h/semaine)', () => {
    expect(INTENSITY_LEVELS.map((l) => [l.name, l.min])).toEqual([['Rookie', 0], ['Practitioner', 2], ['Fighter', 4], ['Warrior', 6], ['Gladiator', 8]])
  })
  it('5 niveaux de bagage technique aux seuils PO (techniques)', () => {
    expect(TECHNIQUE_LEVELS.map((l) => [l.name, l.min])).toEqual([['Explorer', 0], ['Technician', 10], ['Strategist', 25], ['Architect', 50], ['Mastermind', 100]])
  })
  it('10 personas distincts, chacun avec description', () => {
    const all = [...INTENSITY_LEVELS, ...TECHNIQUE_LEVELS]
    expect(new Set(all.map((l) => l.id)).size).toBe(10)
    for (const l of all) expect(l.description.length).toBeGreaterThan(10)
  })
  it('bornes : moins de 2 h = Rookie, 2 h = Practitioner, 7,9 h = Warrior, 8 h = Gladiator', () => {
    expect(levelFor(INTENSITY_LEVELS, 1.9).level.name).toBe('Rookie')
    expect(levelFor(INTENSITY_LEVELS, 2).level.name).toBe('Practitioner')
    expect(levelFor(INTENSITY_LEVELS, 7.9).level.name).toBe('Warrior')
    expect(levelFor(INTENSITY_LEVELS, 8).level.name).toBe('Gladiator')
    expect(levelFor(INTENSITY_LEVELS, 0).level.name).toBe('Rookie')
  })
  it('bornes bagage : 9 Explorer, 10 Technician, 49 Strategist, 50 Architect, 100 Mastermind', () => {
    expect(levelFor(TECHNIQUE_LEVELS, 9).level.name).toBe('Explorer')
    expect(levelFor(TECHNIQUE_LEVELS, 10).level.name).toBe('Technician')
    expect(levelFor(TECHNIQUE_LEVELS, 49).level.name).toBe('Strategist')
    expect(levelFor(TECHNIQUE_LEVELS, 50).level.name).toBe('Architect')
    expect(levelFor(TECHNIQUE_LEVELS, 140).level.name).toBe('Mastermind')
  })
  it('progression vers le niveau suivant', () => {
    const p = levelFor(TECHNIQUE_LEVELS, 15)
    expect(p.next?.name).toBe('Strategist')
    expect(p.remaining).toBe(10)
    expect(p.progress).toBeCloseTo(5 / 15)
  })
  it('dernier niveau : pas de suivant, progression pleine', () => {
    const p = levelFor(TECHNIQUE_LEVELS, 120)
    expect(p.next).toBeNull()
    expect(p.progress).toBe(1)
    expect(p.remaining).toBe(0)
  })
  it('seuils lus depuis la configuration (ajustables)', () => {
    const custom = [{ ...INTENSITY_LEVELS[0], min: 0 }, { ...INTENSITY_LEVELS[1], min: 3 }]
    expect(levelFor(custom, 2.5).level.id).toBe(INTENSITY_LEVELS[0].id)
    expect(PERSONA_CONFIG.minWeeksForAverage).toBeGreaterThanOrEqual(1)
  })
})
