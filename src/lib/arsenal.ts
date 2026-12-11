/* ESG-0102 — Préférence et arsenal personnel (ordre PO du 11/12/2026, section 6).
   Score = moyenne efficacité, facilité, préférence (moteur ESG-0068) ; maîtrise M = (efficacité + facilité) / 2.
   - Mes armes : score ≥ 4.
   - Écartée de l'arsenal : score ≤ 3 et préférence < 2 (règle explicite du PO, prioritaire) ; la technique et son historique
     sont conservés, elle n'est jamais un axe d'amélioration.
   - Mon potentiel : préférence ≥ 4 et maîtrise < 4.
   - Mes acquis : maîtrise ≥ 4 et préférence ≤ 2 (seuil « peu appréciée » : À valider).
   - Non prioritaires : les autres techniques notées.
   Axe d'amélioration : score ≤ 3 sauf préférence < 2. Classement uniquement avec les trois notes. */
import type { TechniqueAssessment } from '../types'
import { matrixScore } from './matrix'
import { techniqueMastery } from './roadToBlackBelt'

export type ArsenalCategory = 'arme' | 'potentiel' | 'acquis' | 'non_prioritaire' | 'ecartee' | 'incomplete'
export const ARSENAL_LABELS: Record<Exclude<ArsenalCategory, 'incomplete'>, string> = {
  arme: 'Mes armes', potentiel: 'Mon potentiel', acquis: 'Mes acquis', non_prioritaire: 'Non prioritaires', ecartee: 'Écartées de l’arsenal',
}
type Notes = Partial<Pick<TechniqueAssessment, 'efficacy' | 'ease' | 'preference'>>

export function arsenalCategory(a: Notes | undefined): { category: ArsenalCategory; score: number | null; mastery: number | null; axe: boolean; ecartee: boolean } {
  const score = matrixScore(a)
  const mastery = techniqueMastery(a)
  if (score == null || mastery == null || a?.preference == null) return { category: 'incomplete', score, mastery, axe: false, ecartee: false }
  const ecartee = score <= 3 && a.preference < 2
  const axe = score <= 3 && !ecartee
  const category: ArsenalCategory = score >= 4 ? 'arme' : ecartee ? 'ecartee' : a.preference >= 4 && mastery < 4 ? 'potentiel'
    : mastery >= 4 && a.preference <= 2 ? 'acquis' : 'non_prioritaire'
  return { category, score, mastery, axe, ecartee }
}

export interface ArsenalEntry { id: string; name: string; score: number; mastery: number; preference: number; axe: boolean }
export function personalArsenal(i: { techniques: { id: string; name: string }[]; assessments: TechniqueAssessment[]; me?: string }) {
  const byId = new Map((i.me ? i.assessments.filter((a) => a.user_id === i.me) : i.assessments).map((a) => [a.technique_id, a]))
  const groups: Record<Exclude<ArsenalCategory, 'incomplete'>, ArsenalEntry[]> = { arme: [], potentiel: [], acquis: [], non_prioritaire: [], ecartee: [] }
  for (const t of i.techniques) {
    const a = byId.get(t.id)
    const c = arsenalCategory(a)
    if (c.category === 'incomplete') continue
    groups[c.category].push({ id: t.id, name: t.name, score: c.score!, mastery: c.mastery!, preference: a!.preference!, axe: c.axe })
  }
  for (const list of Object.values(groups)) list.sort((x, y) => y.score - x.score || x.name.localeCompare(y.name, 'fr'))
  return groups
}
