// ESG-0073 — « À toi de jouer » : 1 à 3 objectifs personnalisés, chacun relié à un indicateur et à une action directe.
import { describe, expect, it } from 'vitest'
import { playGoals } from '../playGoals'
import { buildMatrix } from '../matrix'
import { trainingProfile } from '../trainingProfile'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment, TrainingSession } from '../../types'

const ref = (id: string, family: string, belt: string): ReferenceTechnique => ({ id, name: id, aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: belt, created_at: '', kind: 'technique', family })
const link = (t: string, r: string): CrossRef => ({ id: t + r, owner_id: 'me', technique_id: t, reference_id: r, relation: 'identique', note: null, created_at: '' })
const a = (t: string, efficacy: number | null, ease: number | null, preference: number | null): TechniqueAssessment => ({ user_id: 'me', technique_id: t, efficacy, ease, preference, difficulty: null, experience: null, updated_at: '' })
const s = (d: string, m: number): TrainingSession => ({ id: d, owner_id: 'me', session_date: d, duration_min: m, session_type: 'cours', gi: 'gi', intensity: null, rounds: null, notes: null, technique_ids: [], created_at: '' })

const refs = [ref('Kimura', 'Soumissions', 'blanche'), ref('Triangle', 'Soumissions', 'blanche'), ref('Sprawl', 'Évasions et défenses', 'blanche'), ref('DLR', 'Gardes', 'bleue')]
const today = '2026-12-10'

describe('playGoals', () => {
  it('propose au plus 3 objectifs, chacun avec un indicateur, une cible et une action accessible', () => {
    const matrix = buildMatrix({ references: refs, techniques: [{ id: 'k', name: 'Kimura' }, { id: 't', name: 'Triangle' }, { id: 'x', name: 'Paper cut' }],
      crossRefs: [link('k', 'Kimura'), link('t', 'Triangle')], assessments: [a('k', 5, 5, 5), a('t', 2, 3, 3)] })
    const profile = trainingProfile({ me: 'me', today, sessions: [s('2026-12-01', 200), s('2026-11-24', 200), s('2026-11-17', 200), s('2026-11-10', 200)] })
    const goals = playGoals({ matrix, profile })
    expect(goals).toHaveLength(3)
    for (const g of goals) {
      expect(g.kpi).toBeTruthy()
      expect(g.title).toBeTruthy()
      expect(g.to).toMatch(/^\//)
      expect(g.action).toBeTruthy()
    }
    expect(goals.map((g) => g.id)).toEqual(['renforcer', 'couvrir', 'entrainement'])
    expect(goals[0]).toMatchObject({ title: 'Renforce « Triangle »', kpi: 'Score 2,7/5 · axe d\'amélioration', to: '/bagage?famille=Soumissions&grade=blanche' })
    expect(goals[1]).toMatchObject({ kpi: 'Faixa Branca : 2/3 techniques évaluées', to: '/bagage?famille=%C3%89vasions%20et%20d%C3%A9fenses&grade=blanche' })
    expect(goals[2]).toMatchObject({ kpi: 'Profil régulier · 3,3 h/semaine', title: 'Atteins 4 h cette semaine pour passer au profil engagé', to: '/journal?nouvelle=1' })
  })
  it('sans technique reliée au référentiel, la première étape est de relier ses techniques', () => {
    const matrix = buildMatrix({ references: refs, techniques: [{ id: 'x', name: 'Paper cut' }], crossRefs: [], assessments: [] })
    const goals = playGoals({ matrix, profile: trainingProfile({ me: 'me', today, sessions: [] }) })
    expect(goals[0]).toMatchObject({ id: 'relier', kpi: '1 technique hors référentiel', to: '/correspondances' })
    expect(goals.find((g) => g.id === 'entrainement')).toMatchObject({ kpi: 'Pas encore de semaine complète enregistrée', title: 'Enregistre ta prochaine séance' })
  })
  it('une note incomplète passe avant une fiche jamais évaluée', () => {
    const matrix = buildMatrix({ references: refs, techniques: [{ id: 'k', name: 'Kimura' }], crossRefs: [link('k', 'Kimura')], assessments: [a('k', 5, null, 4)] })
    const cover = playGoals({ matrix, profile: trainingProfile({ me: 'me', today, sessions: [] }) }).find((g) => g.id === 'couvrir')
    expect(cover).toMatchObject({ title: 'Complète la note de « Kimura » (facilité)' })
  })
})
