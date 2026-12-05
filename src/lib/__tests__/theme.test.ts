import { describe, it, expect } from 'vitest'
import { seasonalTheme } from '../theme'

describe('seasonalTheme', () => {
  it('varie légèrement selon la période de la saison sportive', () => {
    expect(seasonalTheme('2026-12-05').name).toBe('hiver')
    expect(seasonalTheme('2027-04-10').name).toBe('printemps')
    expect(seasonalTheme('2027-07-01').name).toBe('été')
    expect(seasonalTheme('2026-09-15').name).toBe('rentrée')
  })
  it('garde la palette de base (vert profond, sable) et ne change que l’accent', () => {
    const a = seasonalTheme('2026-12-05'), b = seasonalTheme('2027-07-01')
    expect(a.base).toEqual(b.base)
    expect(a.accent).not.toBe(b.accent)
  })
})
