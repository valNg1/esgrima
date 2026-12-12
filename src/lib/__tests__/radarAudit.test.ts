// Pré-UAT PO du 12/12 (DT) — le graphique et Ma conquête technique partagent la même source et le même moteur de scoring.
import { describe, it, expect } from 'vitest'
import { radarAudit } from '../radarAudit'
import { buildMatrix } from '../matrix'
import { radarAxes } from '../radarProfile'
import { conquest } from '../conquest'

const ref = (id: string, family: string, belt = 'blanche') => ({ id, name: id, aliases: [], category: null, technique_type: null, position_start: null, description: null,
  source_label: 'Base JJB', source_url: null, belt_level: belt, created_at: '', kind: 'technique', family, evaluable: true, canonical_key: id }) as never
const a = (technique_id: string, e: number | null, f: number | null, p: number | null) => ({ user_id: 'u', technique_id, efficacy: e, ease: f, preference: p, experience: null, difficulty: null, updated_at: '' }) as never
const links = (tid: string, rid: string) => ({ id: tid + rid, owner_id: 'u', technique_id: tid, reference_id: rid, relation: 'identique', note: null, created_at: '' }) as never
const tech = (id: string, category: string) => ({ id, name: id, category }) as never

function setup(extraLink?: [string, string]) {
  const techniques = [tech('k', 'Soumissions'), tech('t', 'Soumissions'), tech('g', 'Gardes'), tech('h', 'Gardes'), tech('z', 'Prises du dos')]
  const assessments = [a('k', 5, 4, 3), a('t', 3, 3, 3), a('g', 4, 4, 5), a('h', 2, 2, 1), a('z', null, null, null)]
  const references = [ref('rk', 'Soumissions'), ref('rg', 'Gardes', 'bleue')]
  const crossRefs = [links('k', 'rk'), links('g', 'rg'), ...(extraLink ? [links(...extraLink)] : [])]
  return { own: { techniques, assessments }, matrix: buildMatrix({ references, crossRefs, assessments, techniques } as never) }
}

describe('audit des 8 axes', () => {
  it('même population et même score : radar et conquête donnent la même moyenne par famille', () => {
    const { own, matrix } = setup()
    for (const row of radarAudit(matrix, own)) {
      expect(row.onlyRadar).toEqual([]); expect(row.onlyConquest).toEqual([])
      expect(row.fromConquest).toBe(row.radar)
    }
  })
  it('valeurs attendues : seuils non modifiés, famille sans note jamais traitée comme zéro', () => {
    const { own, matrix } = setup()
    const rows = Object.fromEntries(radarAudit(matrix, own).map((r) => [r.family, r]))
    expect(rows.Soumissions.radar).toBeCloseTo((4 + 3) / 2, 10)
    expect(rows.Gardes.radar).toBeCloseTo(((4 + 4 + 5) / 3 + (2 + 2 + 1) / 3) / 2, 10)
    expect(rows['Prises du dos'].radar).toBeNull()
    expect(rows['Prises du dos'].fromConquest).toBeNull()
  })
  it('les évaluations ne sont pas modifiées par l’audit', () => {
    const { own, matrix } = setup(); const before = JSON.stringify(own.assessments)
    radarAudit(matrix, own); radarAxes(own as never)
    expect(JSON.stringify(own.assessments)).toBe(before)
  })
  it('une technique reliée à une fiche d’une autre famille est détectée', () => {
    const { own, matrix } = setup(['h', 'rk'])
    const g = radarAudit(matrix, own).find((r) => r.family === 'Gardes')!
    expect(g.onlyRadar).toEqual(['h'])
    expect(radarAudit(matrix, own).find((r) => r.family === 'Soumissions')!.onlyConquest).toEqual(['h'])
  })
  it('le nombre de techniques évaluées de la conquête égale celui du radar quand aucune technique n’est reliée à plusieurs fiches', () => {
    const { own, matrix } = setup()
    const fam = conquest(matrix, own as never)
    for (const row of radarAudit(matrix, own)) {
      const f = fam.find((x) => x.family === row.family)!
      expect(f.evaluated).toBe(row.techniquesConquest)
    }
  })
})
