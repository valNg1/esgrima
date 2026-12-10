import type { CrossRef, ReferenceTechnique, Technique } from '../types'
import { normalizeText } from './text'

export const normalizeName = normalizeText

export interface ReferenceSuggestion {
  reference: ReferenceTechnique
  score: number
  matched: string
}

function scoreName(haystack: string, candidate: string): number {
  const c = normalizeText(candidate)
  if (!c) return 0
  if (haystack === c) return 1
  if (` ${haystack} `.includes(` ${c} `)) return 0.8
  const words = c.split(' ').filter((w) => w.length > 2)
  if (!words.length) return 0
  const hit = words.filter((w) => haystack.split(' ').includes(w)).length
  return hit === words.length ? 0.6 : hit / words.length >= 0.5 ? 0.4 : 0
}

export function suggestReferences(t: Technique, refs: ReferenceTechnique[], alreadyLinked: string[] = []): ReferenceSuggestion[] {
  const hay = normalizeText(t.name)
  return refs
    .filter((r) => r.kind !== 'principe' && !alreadyLinked.includes(r.id))
    .map((r) => {
      let best = { score: 0, matched: '' }
      for (const cand of [r.name, ...r.aliases]) {
        const s = scoreName(hay, cand)
        if (s > best.score) best = { score: s, matched: cand }
      }
      return { reference: r, ...best }
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.reference.name.localeCompare(b.reference.name))
}

export function crossRefIndex(refs: CrossRef[]) {
  const byTechnique = new Map<string, CrossRef[]>()
  const byReference = new Map<string, CrossRef[]>()
  for (const c of refs) {
    byTechnique.set(c.technique_id, [...(byTechnique.get(c.technique_id) ?? []), c])
    byReference.set(c.reference_id, [...(byReference.get(c.reference_id) ?? []), c])
  }
  return { byTechnique, byReference }
}
