/* ESG-0073 (Fighter Journey FJ-F) — « À toi de jouer » : 1 à 3 objectifs personnalisés, concrets, accessibles en un geste.
   Principe PO : aucun indicateur sans objectif, aucun objectif sans action directe. Calcul déterministe sur les données réelles. */
import { FAIXA, formatScore, technicalLevel, type Matrix } from './matrix'
import type { TrainingProfile } from './trainingProfile'

export interface PlayGoal { id: 'relier' | 'renforcer' | 'couvrir' | 'entrainement'; kpi: string; title: string; action: string; to: string }

const cellLink = (family: string, belt: string) => `/bagage?famille=${encodeURIComponent(family)}&grade=${belt}`
const hours = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h`

export function playGoals(i: { matrix: Matrix; profile: TrainingProfile }): PlayGoal[] {
  const goals: PlayGoal[] = []
  const refs = i.matrix.cells.flatMap((c) => c.references.map((r) => ({ ...r, family: c.family, belt: c.belt })))
  const evaluated = refs.filter((r) => r.score != null)

  if (i.matrix.outside.length && !refs.some((r) => r.linked.length)) {
    const n = i.matrix.outside.length
    goals.push({ id: 'relier', kpi: `${n} technique${n > 1 ? 's' : ''} hors référentiel`, title: 'Relie tes techniques au référentiel pour remplir ta matrice', action: 'Relier mes techniques', to: '/correspondances' })
  }

  const weakest = evaluated.filter((r) => r.score! <= 3).sort((x, y) => x.score! - y.score!)[0]
  if (weakest) goals.push({ id: 'renforcer', kpi: `Score ${formatScore(weakest.score!)}/5 · axe d'amélioration`, title: `Renforce « ${weakest.reference.name} »`,
    action: 'Travailler et réévaluer', to: cellLink(weakest.family, weakest.belt) })

  const level = technicalLevel(i.matrix.byBelt)
  if (level && level.n < level.N) {
    const pending = refs.filter((r) => r.belt === level.belt && r.score == null)
    const target = pending.find((r) => r.state === 'incomplet') ?? pending[0]
    if (target) goals.push({ id: 'couvrir', kpi: `${FAIXA[target.belt]} : ${level.n}/${level.N} techniques évaluées`,
      title: target.state === 'incomplet' ? `Complète la note de « ${target.reference.name} » (${target.missing.join(', ')})` : `Évalue « ${target.reference.name} »`,
      action: 'Ouvrir la cellule', to: cellLink(target.family, target.belt) })
  }

  const p = i.profile
  if (p.average == null) goals.push({ id: 'entrainement', kpi: 'Pas encore de semaine complète enregistrée', title: 'Enregistre ta prochaine séance', action: 'Enregistrer un entraînement', to: '/journal?nouvelle=1' })
  else goals.push({ id: 'entrainement', kpi: `Profil ${p.label} · ${hours(p.average)}/semaine`,
    title: p.next ? `Atteins ${hours(p.next.from)} cette semaine pour passer au profil ${p.next.label}` : `Garde ton rythme de ${hours(p.average)} par semaine`,
    action: 'Enregistrer un entraînement', to: '/journal?nouvelle=1' })

  return goals.slice(0, 3)
}
