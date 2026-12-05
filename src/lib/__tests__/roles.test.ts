import { describe, it, expect } from 'vitest'
import { canManage, roleLabel, navForRole, isRole } from '../roles'

describe('roles', () => {
  it('admin et dirigeant ont les mêmes habilitations', () => {
    expect(canManage('admin')).toBe(true)
    expect(canManage('dirigeant')).toBe(true)
    expect(navForRole('admin').map((n) => n.to)).toEqual(navForRole('dirigeant').map((n) => n.to))
  })
  it("l'élève ne gère pas", () => {
    expect(canManage('eleve')).toBe(false)
    expect(canManage(null)).toBe(false)
  })
  it("l'élève ne voit ni administration ni référentiel en écriture", () => {
    const paths = navForRole('eleve').map((n) => n.to)
    expect(paths).not.toContain('/admin')
    expect(paths).toContain('/bibliotheque')
    expect(paths).toContain('/journal')
    expect(paths).toContain('/cours')
  })
  it('le staff voit les 10 modules + Mes ressources', () => {
    expect(navForRole('admin').map((n) => n.to)).toEqual([
      '/', '/chief-of-staff', '/bibliotheque', '/ressources', '/presentes', '/culture', '/referentiel', '/correspondances', '/journal', '/cours', '/saison', '/enchainements', '/admin',
    ])
  })
  it('libellés et garde de type', () => {
    expect(roleLabel('dirigeant')).toBe('Dirigeant')
    expect(roleLabel('eleve')).toBe('Élève')
    expect(isRole('admin')).toBe(true)
    expect(isRole('root')).toBe(false)
    expect(isRole(null)).toBe(false)
  })
})
