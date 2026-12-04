import { describe, it, expect } from 'vitest'
import { parseTrainingNotes, detectUncertainty, inferCategory, detectDuplicates, FAMILIES } from '../notesImport'
import { tech } from '../../test/fixtures'

describe('parseTrainingNotes', () => {
  it('retourne une liste vide pour un texte vide', () => {
    expect(parseTrainingNotes('')).toEqual([])
    expect(parseTrainingNotes('   \n\n  ')).toEqual([])
  })

  it('découpe par blocs séparés par une ligne vide et préserve la note originale à l’identique', () => {
    const raw = 'Armbar depuis la garde fermée\ncontrôler le bras, pivoter\n\nKimura en demi-garde\nverrouiller le poignet'
    const drafts = parseTrainingNotes(raw)
    expect(drafts).toHaveLength(2)
    expect(drafts[0].name).toBe('Armbar depuis la garde fermée')
    expect(drafts[0].original_note).toBe('Armbar depuis la garde fermée\ncontrôler le bras, pivoter')
    expect(drafts[0].steps).toBe('contrôler le bras, pivoter')
    expect(drafts[1].original_note).toBe('Kimura en demi-garde\nverrouiller le poignet')
  })

  it('accepte les puces et titres markdown comme débuts de bloc', () => {
    const drafts = parseTrainingNotes('# Triangle\nangle 45°\n- Passage toreando\n- Balayage ciseaux')
    expect(drafts.map((d) => d.name)).toEqual(['Triangle', 'Passage toreando', 'Balayage ciseaux'])
    expect(drafts[0].original_note).toBe('# Triangle\nangle 45°')
  })

  it('signale les interprétations incertaines sans modifier la note', () => {
    const drafts = parseTrainingNotes('Berimbolo ?? pas sûr du nom\ntourner sous le partenaire')
    expect(drafts[0].uncertain).toBe(true)
    expect(drafts[0].uncertainty_note).toMatch(/note/i)
    expect(drafts[0].original_note).toContain('pas sûr du nom')
  })

  it("marque comme incertaine une technique dont la catégorie n'a pas pu être déduite", () => {
    const [d] = parseTrainingNotes('Truc vu au cours de jeudi')
    expect(d.category).toBeNull()
    expect(d.uncertain).toBe(true)
  })

  it('tronque un nom trop long', () => {
    const [d] = parseTrainingNotes('a'.repeat(200))
    expect(d.name.length).toBeLessThanOrEqual(80)
    expect(d.original_note).toHaveLength(200)
  })
})

describe('detectUncertainty', () => {
  it.each(['je crois', 'peut-être', 'à vérifier', '??', 'pas sûr', 'je ne sais plus'])('détecte « %s »', (s) => {
    expect(detectUncertainty(`Kimura ${s}`)).toBe(true)
  })
  it('ignore un texte affirmatif', () => {
    expect(detectUncertainty('Kimura depuis la garde fermée')).toBe(false)
  })
})

describe('inferCategory', () => {
  it.each([
    ['Armbar garde fermée', 'Soumissions'],
    ['Étranglement croisé', 'Soumissions'],
    ['Passage de garde toreando', 'Passages de garde'],
    ['Balayage ciseaux', 'Renversements'],
    ['Sweep butterfly', 'Renversements'],
    ['Sortie de montée', 'Évasions et défenses'],
    ['Double leg takedown', 'Combat debout'],
    ['Prise du dos depuis la tortue', 'Prises du dos'],
    ['Drill depuis la garde fermée', 'Drills'],
    ['Contrôle 100 kg', 'Contrôles et immobilisations'],
  ])('%s → %s', (input, expected) => {
    expect(inferCategory(input)).toBe(expected)
  })
  it('retourne null si rien ne correspond', () => {
    expect(inferCategory('Échauffement')).toBeNull()
  })
})

describe('FAMILIES', () => {
  it('reprend la taxonomie initiale du DT (10 familles)', () => {
    expect(FAMILIES).toEqual(['Combat debout', 'Gardes', 'Passages de garde', 'Renversements', 'Contrôles et immobilisations', 'Transitions', 'Prises du dos', 'Évasions et défenses', 'Soumissions', 'Drills'])
  })
})

describe('parseTrainingNotes — maîtrise', () => {
  it("n'attribue jamais de niveau de maîtrise", () => {
    expect(parseTrainingNotes('Kimura')[0].mastery).toBeNull()
  })
})

describe('detectDuplicates', () => {
  const existing = [tech({ id: 'k', name: 'Kimura', name_en: 'Kimura', code: 'ESG-T-0001' }), tech({ id: 'j', name: 'Clé de bras (Juji Gatame)', name_en: 'Armbar' })]
  it('repère un doublon par nom normalisé, alias EN ou nom contenu', () => {
    const d = detectDuplicates(parseTrainingNotes('KIMURA\n\nArmbar\n\nBerimbolo'), existing)
    expect(d.map((x) => x.duplicateOf?.id ?? null)).toEqual(['k', 'j', null])
  })
  it('repère les doublons à l’intérieur d’un même import', () => {
    const d = detectDuplicates(parseTrainingNotes('Triangle\n\ntriangle'), [])
    expect(d[1].duplicateInBatch).toBe(0)
  })
})
