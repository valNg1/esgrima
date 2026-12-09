// RW-0001 (FCT-01) : panneau Ma progression.
import { describe, expect, it } from 'vitest'
import { progressTile } from '../profileInsights'

describe('Panneau Ma progression', () => {
  it('affiche les heures et stripes restants avant le prochain statut', () => {
    expect(progressTile({ next: { name: 'Prospect' }, remainingHours: 97, remainingStripes: 2 })).toEqual({ value: '97 h', detail: '2 stripes', label: 'Vers Prospect' })
    expect(progressTile({ next: { name: 'Prelim' }, remainingHours: 0.5, remainingStripes: 1 }).detail).toBe('1 stripe')
  })
  it('statut maximal atteint', () => {
    expect(progressTile({ next: undefined, remainingHours: 0, remainingStripes: 0 })).toEqual({ value: 'Max', detail: '', label: 'Statut atteint' })
  })
})
