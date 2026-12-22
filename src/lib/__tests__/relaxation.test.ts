import { describe, it, expect } from 'vitest'
import { relaxationAxis, RELAXATION_WINDOW, RELAXATION_TARGET, isRelaxationScore } from '../relaxation'

const s = (id: string, date: string, relaxation: number | null, owner = 'u1') => ({ id, owner_id: owner, session_date: date, created_at: `${date}T10:00:00Z`, relaxation })

describe('axe Relâchement', () => {
  it('fenêtre de 5 séances et cible pédagogique à valider', () => {
    expect(RELAXATION_WINDOW).toBe(5)
    expect(RELAXATION_TARGET).toBeGreaterThan(0)
    expect(RELAXATION_TARGET).toBeLessThanOrEqual(5)
  })
  it('aucune séance notée : valeur nulle, jamais zéro', () => {
    expect(relaxationAxis([], 'u1')).toEqual({ value: null, evaluated: 0, total: 0 })
    expect(relaxationAxis([s('a', '2026-12-01', null)], 'u1')).toEqual({ value: null, evaluated: 0, total: 0 })
  })
  it('moyenne des notes disponibles quand il y en a moins de 5', () => {
    expect(relaxationAxis([s('a', '2026-12-01', 2), s('b', '2026-12-02', 4)], 'u1')).toEqual({ value: 3, evaluated: 2, total: 2 })
  })
  it('moyenne des 5 dernières séances notées, les plus récentes d’abord', () => {
    const rows = [1, 1, 5, 5, 5, 5, 5].map((n, i) => s(`s${i}`, `2026-12-0${i + 1}`, n))
    expect(relaxationAxis(rows, 'u1')).toEqual({ value: 5, evaluated: 5, total: 7 })
  })
  it('ignore les séances sans note, les autres pratiquants et les notes hors 1–5', () => {
    const rows = [s('a', '2026-12-01', 3), s('b', '2026-12-02', null), s('c', '2026-12-03', 5, 'u2'), s('d', '2026-12-04', 9 as number), s('e', '2026-12-05', 0)]
    expect(relaxationAxis(rows, 'u1')).toEqual({ value: 3, evaluated: 1, total: 1 })
  })
  it('à date égale, la séance créée en dernier compte comme la plus récente', () => {
    const rows = [
      { ...s('a', '2026-12-01', 1), created_at: '2026-12-01T08:00:00Z' }, { ...s('b', '2026-12-01', 5), created_at: '2026-12-01T20:00:00Z' },
      ...[5, 5, 5, 5].map((n, i) => s(`x${i}`, `2026-12-0${i + 2}`, n)),
    ]
    expect(relaxationAxis(rows, 'u1').value).toBe(5)
  })
  it('isRelaxationScore valide les entiers de 1 à 5', () => {
    expect([1, 3, 5].every(isRelaxationScore)).toBe(true)
    expect([0, 6, 2.5, null, undefined, '3' as unknown as number].some(isRelaxationScore)).toBe(false)
  })
})
