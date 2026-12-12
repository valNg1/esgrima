import { useRows } from './useRows'
import { useProgression } from './useProgression'
import { useStaffIds } from './useStaffIds'
import { useConquestRating } from './useConquestRating'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment, TrainingSession } from '../types'
import type { Belt } from '../lib/belts'
import { matrixCrossRefs } from '../lib/sharing'
import { roadToBlackBelt } from '../lib/roadToBlackBelt'
import { developCandidates, personalArsenal } from '../lib/arsenal'
import { recommendations } from '../lib/recommendations'
import { fighterStatus } from '../lib/fighterStatus'
import { DECLARED_TO_MATRIX, buildMatrix, technicalLevel } from '../lib/matrix'
import { arsenalProgress } from '../lib/evaluation'

/* Pré-UAT PO du 12/12 (16h27) : une seule source de calcul pour l'Accueil (radar, conquête) et l'onglet Progression
   (Ma progression). Aucune règle de calcul n'est modifiée : ce code est le bloc de calcul de l'Accueil, déplacé tel quel. */
export function useFighterData(categoryOverlay: Record<string, string> = {}) {
  const p = useProgression()
  const library = (p.library ?? []).map((t) => (categoryOverlay[t.id] ? { ...t, category: categoryOverlay[t.id] } : t))
  const assessments = useRows<TechniqueAssessment>('assessments')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const staff = useStaffIds()
  const references = useRows<ReferenceTechnique>('references', 'name')
  const crossRefs = useRows<CrossRef>('crossRefs')
  const profiles = useRows<{ belt: Belt | null }>('practitionerProfiles')
  const me = p.member?.user_id ?? ''
  const rating = useConquestRating({ me, assessments: assessments.rows, techniques: library, crossRefs: crossRefs.rows })
  const matrixReady = !assessments.loading && !assessments.error && !references.loading && !crossRefs.loading && !p.loading
  const visibleLinks = matrixCrossRefs(rating.crossRefs, me, staff)
  const rtbb = roadToBlackBelt({ references: references.rows, crossRefs: visibleLinks, techniques: rating.techniques, assessments: rating.assessments })
  const arsenal = arsenalProgress(rating.assessments, rating.techniques)
  const { stripes } = arsenal
  const matrix = buildMatrix({ references: references.rows, crossRefs: visibleLinks, assessments: rating.assessments, techniques: rating.techniques })
  const groups = personalArsenal({ techniques: rating.techniques, assessments: rating.assessments })
  const preferences = new Map(rating.assessments.flatMap((a) => (a.preference != null ? [[a.technique_id, a.preference] as const] : [])))
  const recos = recommendations({ develop: developCandidates(groups), rtbb, progress: arsenal, preferences })
  const level = references.rows.length ? technicalLevel(matrix.byBelt) : null
  const declared = profiles.rows[0]?.belt ?? null
  const statusAvailable = !p.loading && !assessments.loading && !assessments.error
  const status = p.member ? fighterStatus(p.xp.training.minutes, stripes) : null
  return { p, me, assessments, sessions, references, profiles, rating, matrixReady, rtbb, arsenal, stripes, matrix, groups, recos, level, declared,
    declaredBelt: declared ? DECLARED_TO_MATRIX[declared] : null, statusAvailable, status }
}
