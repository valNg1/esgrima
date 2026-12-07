// Lot A (revue PO 07/12/2026) : statut par capital de points uniquement, six statuts, vingt barrettes.
import { describe, it, expect } from 'vitest'
import { RANKS, rankOf, barretteThresholds } from '../rank'

describe('A2 — six statuts et seuils validés', () => {
  it('noms et seuils exacts', () => {
    expect(RANKS.map((r) => [r.name, r.minXp])).toEqual([
      ['Contender', 0], ['Prospect', 2000], ['Prelim', 7500], ['Main Card', 16000], ['Top Contender', 27000], ['Champion', 40000],
    ])
  })
  it('équivalences de référence (heures seules, techniques seules) cohérentes avec le barème 10 / 100 (ARB-01)', () => {
    expect(RANKS.map((r) => [r.hoursOnly, r.techniquesOnly])).toEqual([[0, 0], [200, 20], [750, 75], [1600, 160], [2700, 270], [4000, 400]])
  })
  it.each([
    [0, 'Contender'], [1999, 'Contender'], [2000, 'Prospect'], [7499, 'Prospect'], [7500, 'Prelim'], [15999, 'Prelim'],
    [16000, 'Main Card'], [26999, 'Main Card'], [27000, 'Top Contender'], [39999, 'Top Contender'], [40000, 'Champion'], [90000, 'Champion'],
  ])('%i points → %s', (xp, name) => {
    expect(rankOf(xp).status.name).toBe(name)
  })
})

describe('A3 — vingt barrettes, cinq étapes égales par intervalle', () => {
  it('seuils exacts du tableau validé', () => {
    expect(barretteThresholds()).toEqual([
      ['Contender', [400, 800, 1200, 1600]],
      ['Prospect', [3100, 4200, 5300, 6400]],
      ['Prelim', [9200, 10900, 12600, 14300]],
      ['Main Card', [18200, 20400, 22600, 24800]],
      ['Top Contender', [29600, 32200, 34800, 37400]],
    ])
  })
  it.each([
    [399, 'Contender', 0], [400, 'Contender', 1], [1599, 'Contender', 3], [1600, 'Contender', 4],
    [3100, 'Prospect', 1], [14300, 'Prelim', 4], [24800, 'Main Card', 4], [37399, 'Top Contender', 3],
  ])('%i points → %s, %i barrette(s)', (xp, name, bars) => {
    const r = rankOf(xp)
    expect([r.status.name, r.barrettes]).toEqual([name, bars])
  })
  it('équivalences recalculées (ARB-01) : 11 500 points → Prelim II, Prelim III à 12 600, 1 100 points = 110 h ou 11 techniques acquises', () => {
    const r = rankOf(11500)
    expect(r.label).toBe('Prelim II')
    expect(r.next).toEqual({ label: 'Prelim III', at: 12600, isStatus: false })
    expect(r.remaining).toBe(1100)
    expect(r.equivalent).toEqual({ hours: 110, techniques: 11, historicalTechniques: 14 })
  })
  it('cas PO réel : 1 420 points → Contender III ; 180 points = 18 h, 2 nouvelles techniques acquises ou 3 techniques historiques acquises', () => {
    const r = rankOf(1420)
    expect([r.label, r.next?.label, r.remaining]).toEqual(['Contender III', 'Contender IV', 180])
    expect(r.equivalent).toEqual({ hours: 18, techniques: 2, historicalTechniques: 3 })
  })
  it('barrette IV → le pas suivant est le changement de statut', () => {
    expect(rankOf(1700).next).toEqual({ label: 'Prospect', at: 2000, isStatus: true })
  })
  it('progression vers la prochaine étape, bornée 0..1', () => {
    expect(rankOf(11500).progress).toBeCloseTo((11500 - 10900) / 1700)
    expect(rankOf(0).progress).toBe(0)
  })
  it('Champion : aucune barrette, aucun pas suivant (degrés hors sujet)', () => {
    const r = rankOf(45000)
    expect([r.label, r.next, r.barrettes, r.remaining]).toEqual(['Champion', null, 0, 0])
  })
  it('clé de rang ordonnée pour détecter un franchissement', () => {
    expect(rankOf(2000).key).toBeGreaterThan(rankOf(1999).key)
    expect(rankOf(800).key).toBeGreaterThan(rankOf(799).key)
    expect(rankOf(820).key).toBe(rankOf(1100).key)
  })
  it('points négatifs ou non numériques → Contender, 0 barrette', () => {
    expect(rankOf(-5).label).toBe('Contender')
    expect(rankOf(Number.NaN).label).toBe('Contender')
  })
})
