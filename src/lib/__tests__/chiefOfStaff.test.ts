import { describe, it, expect } from 'vitest'
import { buildBriefing } from '../chiefOfStaff'
import { tech, session, lesson, event, action } from '../../test/fixtures'

const today = '2026-12-04'

describe('buildBriefing', () => {
  it('propose de démarrer quand tout est vide', () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [], sessions: [], lessons: [], events: [], actions: [] })
    expect(b.priorities[0].kind).toBe('onboarding')
    expect(b.headline).toMatch(/bibliothèque/i)
  })

  it('alerte si aucune séance depuis plus de 7 jours', () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [tech({ id: 't', name: 'Armbar', category: 'Soumission' })], sessions: [session({ id: 's', session_date: '2026-11-20' })], lessons: [], events: [], actions: [] })
    expect(b.priorities.some((p) => p.kind === 'training_gap')).toBe(true)
  })

  it('remonte les notes incertaines à valider', () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [tech({ id: 't', name: 'Berimbolo', uncertain: true })], sessions: [session({ id: 's', session_date: '2026-12-03' })], lessons: [], events: [], actions: [] })
    const p = b.priorities.find((x) => x.kind === 'uncertain_notes')
    expect(p?.title).toMatch(/1 note/)
    expect(p?.to).toBe('/bibliotheque?incertaines=1')
  })

  it('propose des révisions : techniques jamais révisées ou peu maîtrisées', () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [
      tech({ id: 'a', name: 'A', mastery: 1, last_reviewed_at: '2026-10-01T00:00:00Z' }),
      tech({ id: 'b', name: 'B', mastery: 5, last_reviewed_at: '2026-12-01T00:00:00Z' }),
      tech({ id: 'c', name: 'C', mastery: 2, last_reviewed_at: null }),
    ], sessions: [session({ id: 's', session_date: '2026-12-03' })], lessons: [], events: [], actions: [] })
    expect(b.toReview.map((t) => t.id)).toEqual(['c', 'a'])
  })

  it('pour le staff, signale un cours à préparer dans les 7 jours', () => {
    const b = buildBriefing({ today, role: 'dirigeant', techniques: [tech({ id: 't', name: 'x', category: 'Soumission' })], sessions: [session({ id: 's', session_date: '2026-12-03' })], lessons: [lesson({ id: 'l', title: 'Cours garde', planned_date: '2026-12-08', status: 'preparation' })], events: [], actions: [] })
    expect(b.priorities.some((p) => p.kind === 'lesson_to_prepare')).toBe(true)
  })

  it("ne propose pas la préparation de cours à l'élève", () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [], sessions: [], lessons: [lesson({ id: 'l', title: 'x', planned_date: '2026-12-08' })], events: [], actions: [] })
    expect(b.priorities.some((p) => p.kind === 'lesson_to_prepare')).toBe(false)
  })

  it('signale une échéance de saison sous 30 jours et les actions en retard', () => {
    const b = buildBriefing({ today, role: 'eleve', techniques: [], sessions: [], lessons: [], events: [event({ id: 'e', event_date: '2026-12-20', title: 'Open de Paris' })], actions: [action({ id: 'x', title: 'Filmer la garde', due_date: '2026-12-01' })] })
    expect(b.priorities.find((p) => p.kind === 'season_deadline')?.title).toMatch(/Open de Paris/)
    expect(b.priorities.find((p) => p.kind === 'overdue_actions')?.title).toMatch(/1 action/)
  })

  it('trie les priorités par niveau (haute avant moyenne)', () => {
    const b = buildBriefing({ today, role: 'admin', techniques: [tech({ id: 't', name: 'B', uncertain: true })], sessions: [session({ id: 's', session_date: '2026-11-01' })], lessons: [], events: [event({ id: 'e', event_date: '2026-12-06', title: 'Grade' })], actions: [] })
    const levels = b.priorities.map((p) => p.level)
    expect(levels).toEqual([...levels].sort((x, y) => (x === y ? 0 : x === 'haute' ? -1 : y === 'haute' ? 1 : x === 'moyenne' ? -1 : 1)))
  })
})
