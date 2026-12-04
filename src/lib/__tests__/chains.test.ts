import { describe, it, expect } from 'vitest'
import { buildChainGraph, chainPaths } from '../chains'
import { tech, link } from '../../test/fixtures'

const techniques = [
  tech({ id: 'a', name: 'Garde fermée cassée' }),
  tech({ id: 'b', name: 'Armbar' }),
  tech({ id: 'c', name: 'Triangle' }),
  tech({ id: 'd', name: 'Omoplata' }),
  tech({ id: 'z', name: 'Isolée' }),
]
const links = [
  link({ id: 'l1', from_technique_id: 'a', to_technique_id: 'b' }),
  link({ id: 'l2', from_technique_id: 'b', to_technique_id: 'c', kind: 'reaction', trigger_text: 'il retire le bras' }),
  link({ id: 'l3', from_technique_id: 'c', to_technique_id: 'd' }),
  link({ id: 'l4', from_technique_id: 'd', to_technique_id: 'b' }),
  link({ id: 'lx', from_technique_id: 'a', to_technique_id: 'inconnue' }),
]

describe('buildChainGraph', () => {
  it('indexe sorties et entrées en ignorant les liens vers des techniques absentes', () => {
    const g = buildChainGraph(techniques, links)
    expect(g.outgoing.get('a')?.map((l) => l.id)).toEqual(['l1'])
    expect(g.incoming.get('b')?.map((l) => l.id).sort()).toEqual(['l1', 'l4'])
    expect(g.orphans.map((t) => t.id)).toEqual(['z'])
    expect(g.roots.map((t) => t.id)).toEqual(['a'])
  })
})

describe('chainPaths', () => {
  it('énumère les chemins depuis une technique sans boucler', () => {
    const g = buildChainGraph(techniques, links)
    const paths = chainPaths(g, 'a', 6)
    expect(paths).toContainEqual(['a', 'b', 'c', 'd'])
    expect(paths.every((p) => new Set(p).size === p.length)).toBe(true)
  })
  it('respecte la profondeur maximale', () => {
    const g = buildChainGraph(techniques, links)
    expect(chainPaths(g, 'a', 2)).toEqual([['a', 'b']])
  })
  it('retourne le nœud seul s’il n’a pas de suite', () => {
    const g = buildChainGraph(techniques, links)
    expect(chainPaths(g, 'z', 4)).toEqual([['z']])
  })
})
