// RW-0001 (FCT-01) : panneau Ma progression.
import { describe, expect, it } from 'vitest'
import { progressTile } from '../profileInsights'

describe('Panneau Ma progression', () => {
  it('affiche les heures et stripes restants avant le prochain statut', () => {
    expect(progressTile({ next: { name: 'Prospect' }, remainingHours: 97, remainingStripes: 2, stripes: 0 })).toEqual({ value: '97 h', detail: '0 stripe acquise · 2 à acquérir', label: 'Vers Prospect' })
    expect(progressTile({ next: { name: 'Prelim' }, remainingHours: 0.5, remainingStripes: 1, stripes: 5 }).detail).toBe('5 stripes acquises · 1 à acquérir')
  })
  it('contrôle UAT PO 12/12 : stripes acquises distinguées des stripes à acquérir (4 acquises, Prospect en exige 2)', () => {
    expect(progressTile({ next: { name: 'Prospect' }, remainingHours: 75, remainingStripes: 0, stripes: 4 }).detail).toBe('4 stripes acquises · 0 à acquérir')
  })
  it('statut maximal atteint', () => {
    expect(progressTile({ next: undefined, remainingHours: 0, remainingStripes: 0, stripes: 30 })).toEqual({ value: 'Max', detail: '', label: 'Statut atteint' })
  })
})
