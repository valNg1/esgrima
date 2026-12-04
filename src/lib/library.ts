import type { ChainLink, GiMode, Technique } from '../types'
import { normalizeText } from './text'

export interface LibraryFilter {
  q?: string
  category?: string
  gi?: GiMode
  uncertainOnly?: boolean
  position?: string
  mastery?: number
}

export function filterTechniques(list: Technique[], f: LibraryFilter): Technique[] {
  const q = f.q ? normalizeText(f.q) : ''
  return list
    .filter((t) => {
      if (f.category && t.category !== f.category) return false
      if (f.gi && f.gi !== 'both' && t.gi !== f.gi && t.gi !== 'both' && t.gi !== null) return false
      if (f.uncertainOnly && !t.uncertain) return false
      if (f.position && t.position_start !== f.position) return false
      if (f.mastery !== undefined && (t.mastery ?? 0) !== f.mastery) return false
      if (q) {
        const hay = normalizeText([t.code, t.name, t.name_en, t.name_pt, t.category, t.original_note, t.description, t.steps, t.key_points, t.position_start, ...t.tags].filter(Boolean).join(' '))
        if (!hay.includes(q)) return false
      }
      return true
    })
    .sort((a, b) => normalizeText(a.name).localeCompare(normalizeText(b.name), 'fr'))
}

export interface Facet {
  value: string
  count: number
}

function count(values: (string | null)[]): Facet[] {
  const m = new Map<string, number>()
  for (const v of values) if (v) m.set(v, (m.get(v) ?? 0) + 1)
  return [...m].map(([value, c]) => ({ value, count: c })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fr'))
}

export function techniqueFacets(list: Technique[]) {
  return { categories: count(list.map((t) => t.category)), positions: count(list.map((t) => t.position_start)) }
}

export const MASTERY_LEVELS = ['Découverte', "En cours d'acquisition", 'Maîtrisée en drill', 'Maîtrisée en opposition', 'Prête à enseigner']

export function masteryLabel(n: number | null): string {
  if (n == null || n < 1) return 'Non évalué'
  return MASTERY_LEVELS[Math.min(5, Math.round(n)) - 1]
}

export interface RelatedTechnique {
  technique: Technique
  relation: string
}

export function relatedTechniques(id: string, list: Technique[], links: ChainLink[]): RelatedTechnique[] {
  const byId = new Map(list.map((t) => [t.id, t]))
  const self = byId.get(id)
  if (!self) return []
  const out: RelatedTechnique[] = []
  const seen = new Set<string>([id])
  const push = (tid: string | null, relation: string) => {
    const t = tid ? byId.get(tid) : undefined
    if (!t || seen.has(t.id)) return
    seen.add(t.id)
    out.push({ technique: t, relation })
  }
  push(self.parent_id, 'Technique parente')
  list.filter((t) => t.parent_id === id).forEach((t) => push(t.id, 'Variante'))
  self.related_ids.forEach((r) => push(r, 'Associée'))
  list.filter((t) => t.related_ids.includes(id)).forEach((t) => push(t.id, 'Associée'))
  links.filter((l) => l.from_technique_id === id).forEach((l) => push(l.to_technique_id, 'Enchaînement →'))
  links.filter((l) => l.to_technique_id === id).forEach((l) => push(l.from_technique_id, '← Vient de'))
  return out
}
