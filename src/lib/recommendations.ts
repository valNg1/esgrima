/* ESG-0102 — « À toi de jouer » (ordre PO du 11/12/2026, section 7) : au plus trois recommandations, toutes calculées
   sur les données réelles du combattant ; aucune n'est produite sans donnée qui la justifie.
   A. Développer mon jeu : techniques de préférence ≥ 4 et maîtrise < 4 (règle de personnalisation PO), la plus appréciée d'abord.
   B. Consolider mes fondamentaux : objectif du palier Road to Black Belt en cours.
   C. Prochaine distinction : badge Expert le plus proche (règles ESG-0059 inchangées) et stripe.
   Une technique peu appréciée (préférence < 2) n'est jamais proposée en priorité ; si elle est la seule nécessaire au palier,
   la recommandation l'explique. */
import { BADGES_PER_STRIPE } from './evaluation'
import { SHORT_LABELS } from './families'
import { FAIXA } from './matrix'
import { formatPercent, type RtbbResult } from './roadToBlackBelt'
import type { ArsenalEntry } from './arsenal'

export interface Recommendation { id: 'jeu' | 'fondamentaux' | 'distinction'; kpi: string; title: string; action: string; to: string; note?: string }
const LOW_PREFERENCE = 2
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const low = (ids: string[], prefs: Map<string, number>) => {
  const values = ids.flatMap((id) => (prefs.has(id) ? [prefs.get(id)!] : []))
  return values.length > 0 && Math.max(...values) < LOW_PREFERENCE
}

export function recommendations(i: {
  develop: Pick<ArsenalEntry, 'id' | 'name' | 'preference' | 'mastery'>[]
  rtbb: RtbbResult
  progress: { badges: unknown[]; towardStripe: number; nextGoals: { id: string; name: string; missing: string[] }[] }
  preferences: Map<string, number>
}): Recommendation[] {
  const out: Recommendation[] = []

  const potential = [...i.develop].sort((x, y) => y.preference - x.preference || y.mastery - x.mastery || x.name.localeCompare(y.name, 'fr'))[0]
  if (potential) out.push({ id: 'jeu', kpi: `Préférence ${potential.preference}/5 · maîtrise ${fr(potential.mastery)}/5`,
    title: `Développe ton jeu : fais progresser «\u00a0${potential.name}\u00a0»`, action: 'Travailler et réévaluer', to: `/capsule/${potential.id}` })

  const o = i.rtbb.objective
  if (o && o.techniques.length) {
    const liked = o.techniques.filter((t) => !low(t.linkedTechniqueIds, i.preferences))
    const pick = liked[0] ?? o.techniques[0]
    const verb = pick.state === 'a_evaluer' ? 'évalue' : pick.state === 'a_completer' ? 'complète la note de' : 'consolide'
    const stageGlobal = i.rtbb.currentStage?.global ?? o.capital
    out.push({ id: 'fondamentaux',
      kpi: o.kind === 'famille' ? `${SHORT_LABELS[o.family]} ${FAIXA[o.belt]} : ${formatPercent(o.capital)} · seuil 50 %` : `Programme ${FAIXA[o.belt]} : ${formatPercent(stageGlobal)} · seuil 80 %`,
      title: `Consolide tes fondamentaux : ${verb} «\u00a0${pick.name}\u00a0»`, action: 'Ouvrir la famille', to: `/bagage?famille=${encodeURIComponent(o.family)}&grade=${o.belt}`,
      ...(liked.length ? {} : { note: 'Technique peu appréciée, retenue car nécessaire au palier Road to Black Belt en cours.' }) })
  }

  const goal = i.progress.nextGoals.find((g) => !low([g.id], i.preferences))
  if (goal) {
    const badges = i.progress.badges.length
    out.push({ id: 'distinction', kpi: `${badges} badge${badges > 1 ? 's' : ''} · encore ${BADGES_PER_STRIPE - i.progress.towardStripe} avant la prochaine stripe`,
      title: `Badge Expert : complète «\u00a0${goal.name}\u00a0» (${goal.missing.join(', ').toLowerCase()})`, action: 'Noter la technique', to: `/capsule/${goal.id}` })
  }
  return out.slice(0, 3)
}
