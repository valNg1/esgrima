import { describe, it, expect } from 'vitest'
import { CONTEXTS, FEELINGS, validateExperience, progressSummary, recentExperiences, planExperienceSession, groupBySession } from '../experiences'
import { experience, session } from '../../test/fixtures'

describe('référentiels', () => {
  it('4 contextes et 3 ressentis du cahier des charges', () => {
    expect(CONTEXTS.map((c) => c.value)).toEqual(['cours', 'drill', 'randori', 'competition'])
    expect(FEELINGS.map((f) => f.value)).toEqual(['reussi', 'partiel', 'difficulte'])
  })
})

describe('validateExperience', () => {
  it('accepte une saisie minimale (contexte + ressenti, sans commentaire)', () => {
    expect(validateExperience({ context: 'randori', feeling: 'reussi', experienced_on: '2026-12-05', comment: '' }, '2026-12-05')).toEqual([])
  })
  it('exige contexte et ressenti', () => {
    expect(validateExperience({ context: null, feeling: null, experienced_on: '2026-12-05', comment: '' }, '2026-12-05')).toEqual(['Choisis le contexte.', 'Choisis ton ressenti.'])
  })
  it('refuse une date future ou absente, et un commentaire trop long', () => {
    expect(validateExperience({ context: 'cours', feeling: 'partiel', experienced_on: '2026-12-06', comment: '' }, '2026-12-05')).toEqual(['La date ne peut pas être dans le futur.'])
    expect(validateExperience({ context: 'cours', feeling: 'partiel', experienced_on: '', comment: '' }, '2026-12-05')).toEqual(['Indique une date.'])
    expect(validateExperience({ context: 'cours', feeling: 'partiel', experienced_on: '2026-12-05', comment: 'x'.repeat(5001) }, '2026-12-05')).toEqual(['Commentaire limité à 5000 caractères.'])
  })
})

describe('progressSummary', () => {
  it('compte les ressentis sans produire de score', () => {
    const s = progressSummary([
      experience({ id: '1', technique_id: 't', feeling: 'reussi', experienced_on: '2026-12-01' }),
      experience({ id: '2', technique_id: 't', feeling: 'difficulte', experienced_on: '2026-12-03', comment: 'il retire le bras' }),
      experience({ id: '3', technique_id: 't', feeling: 'partiel', experienced_on: '2026-12-02', session_id: 's1' }),
    ])
    expect(s).toEqual({ total: 3, reussi: 1, partiel: 1, difficulte: 1, firstDate: '2026-12-01', lastDate: '2026-12-03', sessions: 1, lastDifficulty: expect.objectContaining({ id: '2' }) })
    expect(Object.keys(s)).not.toContain('score')
  })
  it('gère une liste vide', () => {
    expect(progressSummary([])).toEqual({ total: 0, reussi: 0, partiel: 0, difficulte: 0, firstDate: null, lastDate: null, sessions: 0, lastDifficulty: null })
  })
})

describe('recentExperiences', () => {
  it('trie du plus récent au plus ancien, filtre les difficultés si demandé', () => {
    const list = [
      experience({ id: 'a', technique_id: 't', experienced_on: '2026-12-01', created_at: '2026-12-01T10:00:00Z' }),
      experience({ id: 'b', technique_id: 't', experienced_on: '2026-12-03', feeling: 'difficulte', created_at: '2026-12-03T09:00:00Z' }),
      experience({ id: 'c', technique_id: 't', experienced_on: '2026-12-03', created_at: '2026-12-03T11:00:00Z' }),
    ]
    expect(recentExperiences(list, 2).map((e) => e.id)).toEqual(['c', 'b'])
    expect(recentExperiences(list, 5, true).map((e) => e.id)).toEqual(['b'])
  })
})

describe('planExperienceSession', () => {
  const sessions = [session({ id: 's1', session_date: '2026-12-05', technique_ids: ['x'] }), session({ id: 's2', session_date: '2026-12-01', session_type: 'competition', technique_ids: [] })]
  it('rattache à la séance existante du même jour et ajoute la technique une seule fois', () => {
    expect(planExperienceSession({ techniqueId: 't', date: '2026-12-05', context: 'randori' }, sessions)).toEqual({ sessionId: 's1', create: null, techniqueIds: ['x', 't'] })
    expect(planExperienceSession({ techniqueId: 'x', date: '2026-12-05', context: 'cours' }, sessions)).toEqual({ sessionId: 's1', create: null, techniqueIds: null })
  })
  it('crée une séance si aucune ce jour-là, typée compétition si besoin', () => {
    expect(planExperienceSession({ techniqueId: 't', date: '2026-12-04', context: 'competition' }, sessions)).toEqual({ sessionId: null, create: { session_date: '2026-12-04', session_type: 'competition', technique_ids: ['t'] }, techniqueIds: null })
    expect(planExperienceSession({ techniqueId: 't', date: '2026-12-04', context: 'drill' }, sessions).create?.session_type).toBe('cours')
  })
})

describe('groupBySession', () => {
  it('regroupe par séance puis par date, plus récent en premier', () => {
    const g = groupBySession([
      experience({ id: '1', technique_id: 'a', session_id: 's1', experienced_on: '2026-12-05' }),
      experience({ id: '2', technique_id: 'b', session_id: 's1', experienced_on: '2026-12-05' }),
      experience({ id: '3', technique_id: 'a', session_id: null, experienced_on: '2026-12-01' }),
    ])
    expect(g.map((x) => [x.key, x.date, x.items.map((i) => i.id)])).toEqual([['s1', '2026-12-05', ['1', '2']], ['day:2026-12-01', '2026-12-01', ['3']]])
  })
})
