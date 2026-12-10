import { describe, expect, it } from 'vitest'
import { planReferenceImport, type CorpusEntry } from './referenceImport'
const entry: CorpusEntry = { name: 'Kimura', aliases: ['Ude garami'], source_url: 'https://basejjb.fr/techniques/kimura/', kind: 'technique', family: null, position_start: null, position_end: null, belt_level: null, gi: null, fundamental: null, description: 'Contrôle articulaire du bras.' }
describe('reference import', () => {
  it('preserves historical identity through aliases', () => {
    const old = [{ id: 'historical', name: 'Ude garami', aliases: [] }]
    expect(planReferenceImport(old, [entry]).matches[0].ids).toEqual(['historical'])
    expect(old).toEqual([{ id: 'historical', name: 'Ude garami', aliases: [] }])
  })
  it('does not insert repeated entries', () => {
    expect(planReferenceImport([], [entry, entry]).inserts).toHaveLength(1)
    expect(planReferenceImport([{id:'saved', ...entry}], [entry]).inserts).toHaveLength(0)
  })
  it('isolates ambiguous matches', () => {
    expect(planReferenceImport([{id:'a',name:'Kimura',aliases:[]},{id:'b',name:'Ude garami',aliases:[]}], [entry]).ambiguous).toHaveLength(1)
  })
  it('separates principles and rejects invalid sources', () => {
    const result = planReferenceImport([], [{...entry,kind:'principle'}, {...entry,source_url:'https://example.org'}])
    expect(result.principles).toHaveLength(1)
    expect(result.rejected).toHaveLength(1)
    expect(result.inserts).toHaveLength(0)
  })
})
