/* ESG-0102 — Road to Black Belt (ordre PO du 11/12/2026, arbitrages validés par le PO).
   Score pédagogique sur 100, distinct du grade déclaré et de toute certification officielle.
   - Fiches retenues : celles de la matrice ESG-0068 (Base JJB évaluables, hors principes, 8 familles, une ceinture),
     dédoublonnées par clé canonique ; une fiche historique « même technique » évalue ses déclinaisons.
   - Maîtrise M = (efficacité + facilité) / 2 ; capital C = (M − 1) / 4. Fiche non évaluée : C = 0, jamais un point faible.
     Plusieurs techniques reliées à une fiche : la meilleure maîtrise (À valider).
   - Par grade : capital de famille = moyenne des C ; capital global = moyenne des familles représentées.
   - Palier acquis : global ≥ 0,80, chaque famille ≥ 0,50, paliers précédents acquis. Pas de saut de palier.
   - Arbitrage DT du 12/12/2026 (option A) : le score valorise le capital acquis de tous les grades, indépendamment des paliers
     franchis : score = Σ amplitude × min(1, capital global du grade / 0,80). Les conditions PO (global ≥ 0,80, chaque famille
     ≥ 0,50, paliers précédents acquis) ne servent qu'à valider les paliers, affichés distinctement sur la frise.
   - Marron 75–87,5 puis noire 87,5–100 : seuils appliqués séparément ; un grade sans fiche n'est pas calculable.
   - Aucun arrondi intermédiaire ; comparaisons aux seuils avec une tolérance de 1e-9 (erreurs de flottant uniquement,
     les capitaux étant des multiples de 1/8 divisés par des effectifs < 1000) ; affichage tronqué à une décimale.
   - Préférence, badges et stripes n'interviennent pas (pas de double comptage). */
import type { CrossRef, ReferenceTechnique, TechniqueAssessment } from '../types'
import { MAIN_FAMILIES, type MainFamily } from './families'
import { buildMatrix, type MatrixBelt } from './matrix'

export interface RtbbStageDef { belt: MatrixBelt; from: number; to: number }
export const RTBB_STAGES: readonly RtbbStageDef[] = [
  { belt: 'blanche', from: 0, to: 20 }, { belt: 'bleue', from: 20, to: 45 }, { belt: 'violette', from: 45, to: 75 },
  { belt: 'marron', from: 75, to: 87.5 }, { belt: 'noire', from: 87.5, to: 100 },
]
/** Paliers affichés sur la barre : la ceinture est atteinte quand le parcours des techniques de la ceinture précédente est acquis. */
export const RTBB_MILESTONES: readonly { belt: MatrixBelt; at: number }[] = [
  { belt: 'blanche', at: 0 }, { belt: 'bleue', at: 20 }, { belt: 'violette', at: 45 }, { belt: 'marron', at: 75 }, { belt: 'noire', at: 100 },
]
export const GLOBAL_THRESHOLD = 0.8
export const FAMILY_THRESHOLD = 0.5
const EPS = 1e-9
const reached = (value: number, threshold: number) => value >= threshold - EPS

type Notes = Partial<Pick<TechniqueAssessment, 'efficacy' | 'ease' | 'preference'>>
export function techniqueMastery(a: Notes | undefined): number | null {
  return a?.efficacy != null && a?.ease != null ? (a.efficacy + a.ease) / 2 : null
}
export const capitalOf = (mastery: number) => (mastery - 1) / 4

export interface RtbbTechnique { referenceId: string; name: string; family: MainFamily; belt: MatrixBelt; mastery: number | null; capital: number; incomplete: boolean; linkedTechniqueIds: string[] }
export interface RtbbFamily { family: MainFamily; total: number; evaluated: number; incomplete: number; capital: number }
export interface RtbbStage extends RtbbStageDef { computable: boolean; families: RtbbFamily[]; global: number; weakest: RtbbFamily | null; acquired: boolean; ratio: number; contribution: number; techniques: RtbbTechnique[] }
export interface RtbbObjective { belt: MatrixBelt; family: MainFamily; kind: 'famille' | 'global'; capital: number; threshold: number; techniques: { referenceId: string; name: string; state: 'a_evaluer' | 'a_completer' | 'a_consolider'; mastery: number | null; linkedTechniqueIds: string[] }[] }
export interface RtbbResult { score: number; validatedUpTo: number; stages: RtbbStage[]; currentStage: RtbbStage | null; objective: RtbbObjective | null; weaknesses: RtbbTechnique[]; limits: string[] }

export function roadToBlackBelt(i: { references: ReferenceTechnique[]; crossRefs: CrossRef[]; techniques: { id: string; name: string }[]; assessments: TechniqueAssessment[]; me?: string }): RtbbResult {
  // Les notes renvoyées par l'API sont déjà celles du pratiquant connecté (RLS esg_practitioner_key, comptes liés compris) ;
  // `me` ne sert qu'à filtrer un jeu de données mixte (tests, outils).
  const mine = i.me ? i.assessments.filter((a) => a.user_id === i.me) : i.assessments
  const matrix = buildMatrix({ references: i.references, crossRefs: i.crossRefs, assessments: mine, techniques: i.techniques })
  const limits: string[] = []
  const stages: RtbbStage[] = RTBB_STAGES.map((def) => {
    const seen = new Set<string>()
    const techniques: RtbbTechnique[] = []
    for (const cell of matrix.cells.filter((c) => c.belt === def.belt)) {
      for (const r of cell.references) {
        const key = r.reference.canonical_key || r.reference.id
        if (seen.has(key)) continue
        seen.add(key)
        const masteries = r.linked.flatMap((l) => { const m = techniqueMastery(l.assessment); return m == null ? [] : [m] })
        const mastery = masteries.length ? Math.max(...masteries) : null
        const incomplete = mastery == null && r.linked.some((l) => l.assessment?.efficacy != null || l.assessment?.ease != null)
        techniques.push({ referenceId: r.reference.id, name: r.reference.name, family: cell.family, belt: def.belt, mastery,
          capital: mastery == null ? 0 : capitalOf(mastery), incomplete, linkedTechniqueIds: r.linked.map((l) => l.technique.id) })
      }
    }
    const families: RtbbFamily[] = MAIN_FAMILIES.flatMap((family) => {
      const list = techniques.filter((t) => t.family === family)
      if (!list.length) return []
      return [{ family, total: list.length, evaluated: list.filter((t) => t.mastery != null).length, incomplete: list.filter((t) => t.incomplete).length,
        capital: list.reduce((s, t) => s + t.capital, 0) / list.length }]
    })
    const computable = families.length > 0
    const global = computable ? families.reduce((s, f) => s + f.capital, 0) / families.length : 0
    const weakest = computable ? families.reduce((w, f) => (f.capital < w.capital ? f : w)) : null
    const ratio = computable ? Math.min(1, global / GLOBAL_THRESHOLD) : 0
    return { ...def, computable, families, global, weakest, acquired: false, ratio, contribution: ratio * (def.to - def.from), techniques }
  })
  let previous = true
  for (const s of stages) {
    s.acquired = previous && s.computable && reached(s.global, GLOBAL_THRESHOLD) && s.families.every((f) => reached(f.capital, FAMILY_THRESHOLD))
    previous = s.acquired
  }
  const noire = stages.find((s) => s.belt === 'noire')!
  if (!noire.computable) limits.push('Aucune technique de ceinture noire dans le référentiel : la sous-étape 87,5–100 n’est pas calculable.')
  const currentStage = stages.find((s) => !s.acquired) ?? null
  const score = Math.min(100, Math.max(0, stages.reduce((sum, s) => sum + s.contribution, 0)))
  const validatedUpTo = stages.filter((s) => s.acquired).reduce((at, s) => Math.max(at, s.to), 0)
  if (currentStage && !currentStage.computable && currentStage.belt !== 'noire') limits.push(`Aucune technique ${currentStage.belt} dans le référentiel : palier non calculable.`)
  return { score, validatedUpTo, stages, currentStage, objective: objectiveOf(currentStage), weaknesses: currentStage ? currentStage.techniques.filter((t) => t.mastery != null && t.capital < FAMILY_THRESHOLD) : [], limits }
}

function objectiveOf(stage: RtbbStage | null): RtbbObjective | null {
  if (!stage || !stage.computable || !stage.weakest) return null
  const famille = !reached(stage.weakest.capital, FAMILY_THRESHOLD)
  const target = famille ? stage.weakest : stage.families.reduce((w, f) => (f.capital < w.capital ? f : w))
  const techniques = stage.techniques.filter((t) => t.family === target.family && t.capital < 1)
    .sort((x, y) => x.capital - y.capital || x.name.localeCompare(y.name, 'fr'))
    .slice(0, 3)
    .map((t) => ({ referenceId: t.referenceId, name: t.name, mastery: t.mastery, linkedTechniqueIds: t.linkedTechniqueIds,
      state: t.mastery == null ? (t.incomplete ? 'a_completer' as const : 'a_evaluer' as const) : 'a_consolider' as const }))
  return { belt: stage.belt, family: target.family, kind: famille ? 'famille' : 'global', capital: target.capital, threshold: famille ? FAMILY_THRESHOLD : GLOBAL_THRESHOLD, techniques }
}

/** Affichage tronqué à une décimale (jamais arrondi au supérieur). */
export function formatRtbb(score: number): string {
  return (Math.floor(score * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
export const formatPercent = (capital: number) => `${Math.floor(capital * 100)} %`
