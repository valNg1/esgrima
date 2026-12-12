/* ESG-0102 v2 — Arsenal personnel (pré-revue PO du 12/12/2026).
   Scoring PO, identique partout (comparaison avant arrondi) : moyenne (efficacité + facilité + préférence) / 3 ;
   ≥ 4 point fort, ≥ 3 et < 4 potentiel, < 3 point faible ; notes incomplètes = non évaluée.
   Règles conservées séparément :
   - Exclusion de l'arsenal : moyenne ≤ 3 et préférence < 2 → « écartée » (ni potentiel ni point faible) ; technique et historique conservés.
   - Personnalisation par préférence (maîtrise M = (efficacité + facilité) / 2) :
     Mes acquis = M ≥ 4 et préférence ≤ 2 ; Non prioritaires = préférence ≤ 2, ni acquis ni écartée (À valider) ;
     Développer mon jeu (À toi de jouer) = préférence ≥ 4 et M < 4. */
import type { TechniqueAssessment } from '../types'
import { isEcartee, matrixScore, tierOf } from './matrix'
import { techniqueMastery } from './roadToBlackBelt'

export type ArsenalTier = 'fort' | 'potentiel' | 'faible' | 'ecartee' | 'non_evaluee'
export type ArsenalGroup = 'fort' | 'potentiel' | 'faible' | 'acquis' | 'non_prioritaire' | 'ecartee'
export const ARSENAL_GROUPS: ArsenalGroup[] = ['fort', 'potentiel', 'faible', 'acquis', 'non_prioritaire', 'ecartee']
export const ARSENAL_LABELS: Record<ArsenalGroup, string> = {
  fort: 'Mes points forts', potentiel: 'Mon potentiel', faible: 'Mes points faibles', acquis: 'Mes acquis', non_prioritaire: 'Non prioritaires', ecartee: 'Techniques écartées',
}
export const ARSENAL_RULES: Record<ArsenalGroup, string> = {
  fort: 'moyenne ≥ 4', potentiel: 'moyenne ≥ 3 et < 4', faible: 'moyenne < 3', acquis: 'maîtrise ≥ 4 et préférence ≤ 2',
  non_prioritaire: 'préférence ≤ 2, hors acquis et écartées', ecartee: 'moyenne ≤ 3 et préférence < 2 (conservées, hors arsenal)',
}
type Notes = Partial<Pick<TechniqueAssessment, 'efficacy' | 'ease' | 'preference'>>

export function arsenalCategory(a: Notes | undefined) {
  const score = matrixScore(a)
  const mastery = techniqueMastery(a)
  if (score == null || mastery == null || a?.preference == null) return { tier: 'non_evaluee' as ArsenalTier, score, mastery, ecartee: false, acquis: false, nonPrioritaire: false }
  const ecartee = isEcartee(score, a.preference)
  const t = tierOf(score)
  const tier: ArsenalTier = ecartee ? 'ecartee' : t === 'fort' ? 'fort' : t === 'intermediaire' ? 'potentiel' : 'faible'
  const acquis = !ecartee && mastery >= 4 && a.preference <= 2
  return { tier, score, mastery, ecartee, acquis, nonPrioritaire: !ecartee && !acquis && a.preference <= 2 }
}

export interface ArsenalEntry { id: string; name: string; score: number; mastery: number; efficacy: number; ease: number; preference: number }
export type PersonalArsenal = Record<ArsenalGroup, ArsenalEntry[]> & { evaluated: number }

export function personalArsenal(i: { techniques: { id: string; name: string }[]; assessments: TechniqueAssessment[]; me?: string }): PersonalArsenal {
  const byId = new Map((i.me ? i.assessments.filter((a) => a.user_id === i.me) : i.assessments).map((a) => [a.technique_id, a]))
  const g: PersonalArsenal = { fort: [], potentiel: [], faible: [], acquis: [], non_prioritaire: [], ecartee: [], evaluated: 0 }
  for (const t of i.techniques) {
    const a = byId.get(t.id)
    const c = arsenalCategory(a)
    if (c.tier === 'non_evaluee') continue
    g.evaluated += 1
    const entry: ArsenalEntry = { id: t.id, name: t.name, score: c.score!, mastery: c.mastery!, efficacy: a!.efficacy!, ease: a!.ease!, preference: a!.preference! }
    g[c.tier as ArsenalGroup].push(entry)
    if (c.acquis) g.acquis.push(entry)
    if (c.nonPrioritaire) g.non_prioritaire.push(entry)
  }
  for (const k of ARSENAL_GROUPS) g[k].sort((x, y) => y.score - x.score || x.name.localeCompare(y.name, 'fr'))
  return g
}

export const developCandidates = (g: PersonalArsenal) => [...g.fort, ...g.potentiel, ...g.faible].filter((t) => t.preference >= 4 && t.mastery < 4)
