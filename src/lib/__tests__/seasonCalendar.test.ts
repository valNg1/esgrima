import { describe, it, expect } from 'vitest'
import { buildSeasonCalendar, familyColor } from '../seasonCalendar'
import { tech } from '../../test/fixtures'

describe('buildSeasonCalendar', () => {
  const today = '2026-12-04'
  it('gère une bibliothèque vide', () => {
    const c = buildSeasonCalendar([], today)
    expect(c.total).toBe(0)
    expect(c.undated).toEqual([])
    expect(c.months.map((m) => m.label)).toEqual(['Septembre 2026', 'Octobre 2026', 'Novembre 2026', 'Décembre 2026'])
    expect(c.months.every((m) => m.boxes.length === 0)).toBe(true)
  })

  it('numérote les cases chronologiquement, non datées en premier, puis par code à date égale', () => {
    const c = buildSeasonCalendar([
      tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03' }),
      tech({ id: 'a', name: 'Americana', code: 'ESG-T-0036', learned_on: '2026-12-03' }),
      tech({ id: 'u', name: 'Underhook', code: 'ESG-T-0010', learned_on: '2026-11-06' }),
      tech({ id: 'p', name: 'Passage', code: 'ESG-T-0001', learned_on: null }),
    ], today)
    expect(c.undated.map((b) => [b.number, b.technique.id])).toEqual([[1, 'p']])
    const nov = c.months.find((m) => m.key === '2026-11')!
    const dec = c.months.find((m) => m.key === '2026-12')!
    expect(nov.boxes.map((b) => [b.number, b.technique.id])).toEqual([[2, 'u']])
    expect(dec.boxes.map((b) => [b.number, b.technique.id])).toEqual([[3, 'a'], [4, 'k']])
    expect(c.ordered.map((b) => b.technique.id)).toEqual(['p', 'u', 'a', 'k'])
    expect(c.total).toBe(4)
  })

  it('libellé de jour lisible et marque les cases du jour', () => {
    const c = buildSeasonCalendar([tech({ id: 'x', name: 'X', learned_on: '2026-12-04' })], today)
    const box = c.ordered[0]
    expect(box.dayLabel).toBe('4 déc.')
    expect(box.isToday).toBe(true)
  })

  it('étend la saison jusqu’au mois d’une technique postérieure à aujourd’hui', () => {
    const c = buildSeasonCalendar([tech({ id: 'f', name: 'F', learned_on: '2027-02-10' })], today)
    expect(c.months.at(-1)?.key).toBe('2027-02')
  })

  it('range une technique antérieure à la saison avec les non datées, sans perdre sa date', () => {
    const c = buildSeasonCalendar([tech({ id: 'o', name: 'Old', learned_on: '2026-06-01' })], today)
    expect(c.undated[0].technique.id).toBe('o')
    expect(c.undated[0].dayLabel).toBe('1 juin')
  })
})

describe('familyColor', () => {
  it('attribue une couleur stable par famille et un gris par défaut', () => {
    expect(familyColor('Soumissions')).toBe(familyColor('Soumissions'))
    expect(familyColor('Soumissions')).not.toBe(familyColor('Gardes'))
    expect(familyColor(null)).toBe('#A8A29E')
  })
})
