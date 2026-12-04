import type { ChainLink, Technique } from '../types'

export interface ChainGraph {
  byId: Map<string, Technique>
  outgoing: Map<string, ChainLink[]>
  incoming: Map<string, ChainLink[]>
  roots: Technique[]
  orphans: Technique[]
}

export function buildChainGraph(techniques: Technique[], links: ChainLink[]): ChainGraph {
  const byId = new Map(techniques.map((t) => [t.id, t]))
  const outgoing = new Map<string, ChainLink[]>()
  const incoming = new Map<string, ChainLink[]>()
  for (const l of links) {
    if (!byId.has(l.from_technique_id) || !byId.has(l.to_technique_id)) continue
    outgoing.set(l.from_technique_id, [...(outgoing.get(l.from_technique_id) ?? []), l])
    incoming.set(l.to_technique_id, [...(incoming.get(l.to_technique_id) ?? []), l])
  }
  const sorted = [...techniques].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  return {
    byId,
    outgoing,
    incoming,
    roots: sorted.filter((t) => outgoing.has(t.id) && !incoming.has(t.id)),
    orphans: sorted.filter((t) => !outgoing.has(t.id) && !incoming.has(t.id)),
  }
}

export function chainPaths(g: ChainGraph, startId: string, maxDepth: number): string[][] {
  const out: string[][] = []
  const walk = (path: string[]) => {
    const next = (g.outgoing.get(path[path.length - 1]) ?? []).filter((l) => !path.includes(l.to_technique_id))
    if (!next.length || path.length >= maxDepth) {
      out.push(path)
      return
    }
    for (const l of next) walk([...path, l.to_technique_id])
  }
  walk([startId])
  return out
}
