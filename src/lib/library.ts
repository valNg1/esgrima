import type { GiMode, Technique } from '../types'
import { normalizeText } from './text'

export interface LibraryFilter {
  q?: string
  category?: string
  gi?: GiMode
  uncertainOnly?: boolean
}

export function filterTechniques(list: Technique[], f: LibraryFilter): Technique[] {
  const q = f.q ? normalizeText(f.q) : ''
  return list
    .filter((t) => {
      if (f.category && t.category !== f.category) return false
      if (f.gi && f.gi !== 'both' && t.gi !== f.gi && t.gi !== 'both') return false
      if (f.uncertainOnly && !t.uncertain) return false
      if (q) {
        const hay = normalizeText([t.name, t.original_note, t.description, t.steps, t.key_points, t.position_start, ...t.tags].filter(Boolean).join(' '))
        if (!hay.includes(q)) return false
      }
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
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

const MASTERY = ['Découverte', 'Vue en cours', 'En apprentissage', 'En application', 'Fiable', 'Maîtrisée']

export function masteryLabel(n: number): string {
  return MASTERY[Math.min(5, Math.max(0, Math.round(n)))]
}
