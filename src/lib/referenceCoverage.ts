import type { CrossRef, ReferenceTechnique } from '../types'

export function referenceCoverage(references: ReferenceTechnique[], links: CrossRef[]) {
  const linked = new Set(links.map((link) => link.reference_id))
  function groupBy(key: 'category' | 'position_start') {
    const groups = new Map<string, { name: string; matched: number; total: number }>()
    for (const reference of references.filter((r) => r.kind !== 'principe')) {
      const name = reference[key]?.trim() || 'Non renseignée'
      const group = groups.get(name) ?? { name, matched: 0, total: 0 }
      group.total++
      if (linked.has(reference.id)) group.matched++
      groups.set(name, group)
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  }
  return { families: groupBy('category'), positions: groupBy('position_start') }
}
