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

describe('Sprint 1 UX 2.0 — navigation à 5 entrées', () => {
  it('exactement Accueil, Techniques, Progression, Entraînement, Inspiration', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(['Accueil', 'Techniques', 'Progression', 'Entraînement', 'Inspiration'])
  })
  it('chaque page conservée est rangée sous une entrée ou dans le menu profil (Bibliothèque, Enchaînements et Ressources retirés du menu à la demande du PO, ESG-0061)', () => {
    const inSections = SECTIONS.flatMap((s) => s.links.map((l) => l.to))
    const inProfile = profileLinks('admin').map((l) => l.to)
    expect(SECTIONS.find((s) => s.label === 'Techniques')!.links).toEqual([{ to: '/bagage', label: 'Mes techniques' }, { to: '/referentiel', label: 'Référentiel' }])
    for (const p of ['/', '/bagage', '/note-audio', '/correspondances', '/referentiel', '/journal', '/intensite', '/chief-of-staff', '/saison', '/culture', '/presentes', '/planning', '/progression', '/conquistas']) expect(inSections).toContain(p)
    expect(inProfile).toEqual(['/cours', '/admin'])
  })
  it('Cours et Administration : menu profil Admin/Dirigeant uniquement', () => {
    expect(profileLinks('eleve')).toEqual([])
  })
  it('entrée active selon la page', () => {
    expect(sectionFor('/')?.label).toBe('Accueil')
    expect(sectionFor('/capsule/abc')?.label).toBe('Techniques')
    expect(sectionFor('/referentiel')?.label).toBe('Techniques')
    expect(sectionFor('/ressources')?.label).toBe('Techniques')
    expect(sectionFor('/chief-of-staff')?.label).toBe('Progression')
    expect(sectionFor('/presentes')?.label).toBe('Inspiration')
    expect(sectionFor('/planning')?.label).toBe('Entraînement')
    expect(sectionFor('/admin')).toBeNull()
    expect(sectionFor('/cours')).toBeNull()
  })
})

describe('pré-UAT PO du 12/12 — Mon profil détaillé conservé sous l’onglet Progression', () => {
  it('/profil-detaille appartient à la section Progression', async () => {
    const { sectionFor } = await import('../roles')
    expect(sectionFor('/profil-detaille')?.label).toBe('Progression')
  })
})
