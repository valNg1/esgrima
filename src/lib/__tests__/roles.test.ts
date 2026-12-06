import { describe, it, expect } from 'vitest'
import { canManage, roleLabel, isRole, SECTIONS, sectionFor, profileLinks } from '../roles'

describe('roles', () => {
  it('admin et dirigeant ont les mêmes habilitations', () => {
    expect(canManage('admin')).toBe(true)
    expect(canManage('dirigeant')).toBe(true)
    expect(profileLinks('admin')).toEqual(profileLinks('dirigeant'))
  })
  it("l'élève ne gère pas", () => {
    expect(canManage('eleve')).toBe(false)
    expect(canManage(null)).toBe(false)
  })
  it('libellés et garde de type', () => {
    expect(roleLabel('dirigeant')).toBe('Dirigeant')
    expect(roleLabel('eleve')).toBe('Élève')
    expect(isRole('admin')).toBe(true)
    expect(isRole('root')).toBe(false)
    expect(isRole(null)).toBe(false)
  })
})

describe('DEC-017 — navigation à 4 entrées', () => {
  it('exactement Accueil, Techniques, Mon parcours, Découvrir', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(['Accueil', 'Techniques', 'Mon parcours', 'Découvrir'])
  })
  it('aucune fonctionnalité perdue : chaque page est rangée dans un univers ou le menu profil', () => {
    const inSections = SECTIONS.flatMap((s) => s.links.map((l) => l.to))
    const inProfile = profileLinks('admin').map((l) => l.to)
    for (const p of ['/', '/bibliotheque', '/enchainements', '/correspondances', '/referentiel', '/journal', '/chief-of-staff', '/ressources', '/saison', '/culture', '/presentes']) expect(inSections).toContain(p)
    expect(inProfile).toEqual(['/cours', '/admin'])
  })
  it('Techniques : référentiel et correspondances en second niveau, accessibles aux élèves', () => {
    expect(SECTIONS[1].links.map((l) => l.to)).toEqual(['/bibliotheque', '/enchainements', '/correspondances', '/referentiel'])
  })
  it('Mon parcours : Chief of Staff et Mes ressources', () => {
    expect(SECTIONS[2].links.map((l) => l.to)).toEqual(expect.arrayContaining(['/chief-of-staff', '/ressources', '/journal', '/saison']))
  })
  it('Cours et Administration : menu profil Admin/Dirigeant uniquement', () => {
    expect(profileLinks('eleve')).toEqual([])
  })
  it('univers actif selon la page', () => {
    expect(sectionFor('/')?.label).toBe('Accueil')
    expect(sectionFor('/capsule/abc')?.label).toBe('Techniques')
    expect(sectionFor('/referentiel')?.label).toBe('Techniques')
    expect(sectionFor('/ressources')?.label).toBe('Mon parcours')
    expect(sectionFor('/chief-of-staff')?.label).toBe('Mon parcours')
    expect(sectionFor('/presentes')?.label).toBe('Découvrir')
    expect(sectionFor('/planning')?.label).toBe('Découvrir')
    expect(sectionFor('/admin')).toBeNull()
  })
})

describe('Sprint UX — vues détaillées rattachées à l’Accueil', () => {
  it('/intensite et /bagage restent dans Accueil sans ajouter d’entrée', () => {
    expect(sectionFor('/intensite')?.label).toBe('Accueil')
    expect(sectionFor('/bagage')?.label).toBe('Accueil')
    expect(SECTIONS).toHaveLength(4)
  })
})

describe('Sprint GARRA — navigation', () => {
  it('pages de progression rattachées à l’Accueil, toujours 4 entrées', () => {
    expect(sectionFor('/progression')?.label).toBe('Accueil')
    expect(sectionFor('/conquistas')?.label).toBe('Accueil')
    expect(SECTIONS).toHaveLength(4)
  })
  it('vie du club en navigation secondaire : Culture JJB, Presentes, Planning', () => {
    expect(SECTIONS[3].links.map((l) => l.to)).toEqual(['/culture', '/presentes', '/planning'])
  })
})
