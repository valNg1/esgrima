// Lot A (revue PO 07/12/2026) : statut par capital de points uniquement, six statuts, vingt barrettes.
import { describe, it, expect } from 'vitest'
import { RANKS, rankOf, barretteThresholds } from '../rank'

describe('A2 — six statuts et seuils validés', () => {
  it('noms et seuils exacts', () => {
    expect(RANKS.map((r) => [r.name, r.minXp])).toEqual([
      ['Contender', 0], ['Prospect', 1200], ['Prelim', 5100], ['Main Card', 12000], ['Top Contender', 22000], ['Champion', 36000],
    ])
  })
  it('équivalences de référence (heures seules, techniques seules) cohérentes avec le barème 10 / 50', () => {
    expect(RANKS.map((r) => [r.hoursOnly, r.techniquesOnly])).toEqual([[0, 0], [120, 24], [510, 102], [1200, 240], [2200, 440], [3600, 720]])
  })
  it.each([
    [0, 'Contender'], [1199, 'Contender'], [1200, 'Prospect'], [5099, 'Prospect'], [5100, 'Prelim'], [11999, 'Prelim'],
    [12000, 'Main Card'], [21999, 'Main Card'], [22000, 'Top Contender'], [35999, 'Top Contender'], [36000, 'Champion'], [90000, 'Champion'],
  ])('%i points → %s', (xp, name) => {
    expect(rankOf(xp).status.name).toBe(name)
  })
})

describe('A3 — vingt barrettes, cinq étapes égales par intervalle', () => {
  it('seuils exacts du tableau validé', () => {
    expect(barretteThresholds()).toEqual([
      ['Contender', [240, 480, 720, 960]],
      ['Prospect', [1980, 2760, 3540, 4320]],
      ['Prelim', [6480, 7860, 9240, 10620]],
      ['Main Card', [14000, 16000, 18000, 20000]],
      ['Top Contender', [24800, 27600, 30400, 33200]],
    ])
  })
  it.each([
    [239, 'Contender', 0], [240, 'Contender', 1], [959, 'Contender', 3], [960, 'Contender', 4],
    [1980, 'Prospect', 1], [10620, 'Prelim', 4], [20000, 'Main Card', 4], [33199, 'Top Contender', 3],
  ])('%i points → %s, %i barrette(s)', (xp, name, bars) => {
    const r = rankOf(xp)
    expect([r.status.name, r.barrettes]).toEqual([name, bars])
  })
  it('exemple PO : 8 500 points → PRELIM II, prochaine barrette Prelim III, 740 points, 74 h ou 15 techniques', () => {
    const r = rankOf(8500)
    expect(r.label).toBe('Prelim II')
    expect(r.next).toEqual({ label: 'Prelim III', at: 9240, isStatus: false })
    expect(r.remaining).toBe(740)
    expect(r.equivalent).toEqual({ hours: 74, techniques: 15 })
  })
  it('barrette IV → le pas suivant est le changement de statut', () => {
    expect(rankOf(1000).next).toEqual({ label: 'Prospect', at: 1200, isStatus: true })
  })
  it('progression vers la prochaine étape, bornée 0..1', () => {
    expect(rankOf(8500).progress).toBeCloseTo((8500 - 7860) / 1380)
    expect(rankOf(0).progress).toBe(0)
  })
  it('Champion : aucune barrette, aucun pas suivant (degrés hors sujet)', () => {
    const r = rankOf(40000)
    expect([r.label, r.next, r.barrettes, r.remaining]).toEqual(['Champion', null, 0, 0])
  })
  it('clé de rang ordonnée pour détecter un franchissement', () => {
    expect(rankOf(1200).key).toBeGreaterThan(rankOf(1199).key)
    expect(rankOf(480).key).toBeGreaterThan(rankOf(479).key)
    expect(rankOf(500).key).toBe(rankOf(700).key)
  })
  it('points négatifs ou non numériques → Contender, 0 barrette', () => {
    expect(rankOf(-5).label).toBe('Contender')
    expect(rankOf(Number.NaN).label).toBe('Contender')
  })
})
