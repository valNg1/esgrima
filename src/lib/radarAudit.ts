import { MAIN_FAMILIES, type MainFamily } from './families'
import type { Matrix } from './matrix'
import { radarAxes } from './radarProfile'
import { matrixScore } from './matrix'
import type { TechniqueAssessment } from '../types'

type Own = { techniques: { id: string; name: string; category?: string | null }[]; assessments: TechniqueAssessment[] }

/** Pré-UAT PO du 12/12 (DT) : audit des 8 axes. Compare, famille par famille, la population du radar (techniques personnelles notées
    de la famille) à celle de Ma conquête technique (techniques reliées aux fiches de la famille + techniques notées hors référentiel).
    Les deux utilisent le même score (matrixScore). Un écart de population signale une technique reliée à une fiche d'une autre famille. */
export function radarAudit(matrix: Matrix, own: Own) {
  const byId = new Map(own.assessments.map((a) => [a.technique_id, a]))
  const radar = radarAxes({ techniques: own.techniques, assessments: own.assessments })
  const placedBy = new Map<MainFamily, Set<string>>(MAIN_FAMILIES.map((f) => [f, new Set<string>()]))
  const placedAll = new Set<string>()
  for (const cell of matrix.cells) for (const r of cell.references) for (const l of r.linked) {
    placedAll.add(l.technique.id)
    const fam = r.reference.family as MainFamily
    if (placedBy.has(fam)) placedBy.get(fam)!.add(l.technique.id)
  }
  return MAIN_FAMILIES.map((family) => {
    const radarIds = own.techniques.filter((t) => t.category === family && matrixScore(byId.get(t.id)) != null).map((t) => t.id)
    const extras = own.techniques.filter((t) => t.category === family && !placedAll.has(t.id) && byId.has(t.id)).map((t) => t.id)
    const conquestIds = [...new Set([...[...placedBy.get(family)!].filter((id) => matrixScore(byId.get(id)) != null), ...extras.filter((id) => matrixScore(byId.get(id)) != null)])]
    const only = (a: string[], b: string[]) => a.filter((id) => !b.includes(id))
    const mean = (ids: string[]) => (ids.length ? ids.reduce((n, id) => n + matrixScore(byId.get(id))!, 0) / ids.length : null)
    const axis = radar.find((a) => a.family === family)!
    return { family, radar: axis.value, fromConquest: mean(conquestIds), techniquesRadar: radarIds.length, techniquesConquest: conquestIds.length,
      onlyRadar: only(radarIds, conquestIds), onlyConquest: only(conquestIds, radarIds) }
  })
}
