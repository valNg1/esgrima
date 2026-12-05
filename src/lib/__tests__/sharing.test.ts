import { describe, it, expect } from 'vitest'
import { libraryTechniques, collectiveVolumes, isOwner, sharedResourcesFor } from '../sharing'
import { tech, resource } from '../../test/fixtures'

const ADMIN = 'admin'
const staff = new Set([ADMIN])

describe('DEC-016 — bibliothèque partagée', () => {
  const rows = [tech({ id: 'a', name: 'Kimura', owner_id: ADMIN }), tech({ id: 'e', name: 'Ma technique', owner_id: 'eleve' }), tech({ id: 'x', name: 'Autre élève', owner_id: 'eleve2' })]
  it('élève : capsules du professeur + les siennes, jamais celles des autres élèves', () => {
    expect(libraryTechniques(rows, 'eleve', staff).map((t) => t.id)).toEqual(['a', 'e'])
  })
  it('admin : ses capsules, sans les capsules personnelles des élèves', () => {
    expect(libraryTechniques(rows, ADMIN, staff).map((t) => t.id)).toEqual(['a'])
  })
  it('tant que l’équipe n’est pas connue : seulement les siennes', () => {
    expect(libraryTechniques(rows, 'eleve', null).map((t) => t.id)).toEqual(['e'])
  })
  it('seul le propriétaire modifie une capsule', () => {
    expect(isOwner(rows[0], 'eleve')).toBe(false)
    expect(isOwner(rows[0], ADMIN)).toBe(true)
  })
  it('contenus pédagogiques du professeur rattachés à la capsule', () => {
    const res = [resource({ id: 'r1', owner_id: ADMIN }), resource({ id: 'r2', owner_id: 'eleve' }), resource({ id: 'r3', owner_id: ADMIN })]
    const links = [{ resource_id: 'r1', technique_id: 'a', owner_id: ADMIN, created_at: '' }, { resource_id: 'r3', technique_id: 'z', owner_id: ADMIN, created_at: '' }]
    expect(sharedResourcesFor('a', res, links, 'eleve', staff).map((r) => r.id)).toEqual(['r1'])
    expect(sharedResourcesFor('a', res, links, ADMIN, staff)).toEqual([])
  })
})

describe('DEC-015 — volume collectif', () => {
  it('heures saisies par l’équipe, visibles de tous ; les éventuelles saisies personnelles sont ignorées', () => {
    const v = [
      { owner_id: ADMIN, week_start: '2026-11-30', hours: 8, updated_at: '2026-12-01' },
      { owner_id: 'eleve', week_start: '2026-11-30', hours: 1, updated_at: '2026-12-02' },
    ]
    expect(collectiveVolumes(v, staff)).toEqual([v[0]])
  })
  it('deux membres de l’équipe sur la même semaine : la saisie la plus récente', () => {
    const v = [
      { owner_id: ADMIN, week_start: '2026-11-30', hours: 8, updated_at: '2026-12-01' },
      { owner_id: 'dir', week_start: '2026-11-30', hours: 9, updated_at: '2026-12-03' },
    ]
    expect(collectiveVolumes(v, new Set([ADMIN, 'dir']))).toEqual([v[1]])
  })
})
