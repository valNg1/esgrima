import { useState } from 'react'
import { assessTechnique, insertRow } from '../lib/api'
import type { CellTechniqueRow } from '../components/CellTechniqueList'
import type { MatrixCriterion } from '../lib/matrix'
import type { CrossRef, Technique, TechniqueAssessment } from '../types'

/* ESG-0102 — notation directe depuis Ma conquête technique : la note est enregistrée puis appliquée localement, pour que
   carrés, score Road to Black Belt et recommandations se recalculent immédiatement ; la première note d'une fiche non reliée
   crée la technique personnelle et sa correspondance « identique » (comme dans Mes techniques, ESG-0068). */
export function useConquestRating<T extends { id: string; name: string }>(i: { me: string; assessments: TechniqueAssessment[]; techniques: T[]; crossRefs: CrossRef[] }) {
  const [local, setLocal] = useState<Record<string, Partial<TechniqueAssessment>>>({})
  const [created, setCreated] = useState<Technique[]>([])
  const [links, setLinks] = useState<CrossRef[]>([])
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string | null>>({})

  const known = new Set(i.assessments.map((a) => a.technique_id))
  const assessments = [
    ...i.assessments.map((a) => (local[a.technique_id] ? { ...a, ...local[a.technique_id] } : a)),
    ...Object.entries(local).filter(([id]) => !known.has(id)).map(([id, patch]) => ({ user_id: i.me, technique_id: id, efficacy: null, ease: null, experience: null, difficulty: null, preference: null, updated_at: '', ...patch }) as TechniqueAssessment),
  ]
  const ids = new Set(i.techniques.map((t) => t.id))
  const techniques = [...i.techniques, ...(created.filter((t) => !ids.has(t.id)) as unknown as T[])]
  const linkIds = new Set(i.crossRefs.map((c) => c.id))
  const crossRefs = [...i.crossRefs, ...links.filter((c) => !linkIds.has(c.id))]

  async function rate(row: CellTechniqueRow, field: MatrixCriterion, value: number) {
    setErrors((e) => ({ ...e, [row.key]: null }))
    setPending((p) => ({ ...p, [row.key]: true }))
    try {
      let id = row.key.slice(5)
      if (!row.linked) {
        const technique = await insertRow<Technique>('techniques', { name: row.referenceName, category: row.family ?? null, description: `Fiche créée depuis Ma conquête technique (référentiel : ${row.referenceName}).` })
        const link = await insertRow<CrossRef>('crossRefs', { technique_id: technique.id, reference_id: row.referenceId, relation: 'identique' })
        setCreated((c) => [...c, technique])
        setLinks((l) => [...l, link])
        id = technique.id
      }
      await assessTechnique(id, field, value)
      setLocal((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), [field]: value } }))
    } catch (e) {
      setErrors((er) => ({ ...er, [row.key]: `Note non enregistrée : ${e instanceof Error ? e.message : String(e)}` }))
    } finally {
      setPending((p) => ({ ...p, [row.key]: false }))
    }
  }
  return { assessments, techniques, crossRefs, pending, errors, rate }
}
