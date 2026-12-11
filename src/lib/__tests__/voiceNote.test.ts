// ESG-0060 — Note audio de séance. Cas de référence : note dictée par le PO le 09/12/2026 (verbatim).
import { describe, expect, it } from 'vitest'
import { parseVoiceNote } from '../voiceNote'

const PO_NOTE = "Ouais, séance, super intense. On a retravaillé, position 100 kg, enfin en croix et ce qu'on a travaillé là, c'est, un étranglement qu'on appelle paper shock, non, paper cut. Super intéressant. Voilà, principalement paper cut. Écoute, après sur l'expérience, j'ai eu du mal à repasser Sao Paulo. C'est trop prévisible sur prise de main. Donc ça, c'est un gradé qui me l'a dit. Donc je rétrograde mon score de 4 à 3 sur Sao Paulo Pass. Ensuite, parmi les trucs positifs, c'est j'étais pris sur le dos et on m'a pas soumis une fois que j'étais sur le dos. Donc voilà, petit compte rendu de la séance intense. Très bien, 4 sur 5. Voilà."

const techniques = [
  { id: 'sp', name: 'Passage São Paulo' },
  { id: 'f100', name: 'Finitions depuis le 100 kg' },
  { id: 'dos', name: 'Prise du dos (No-Gi)' },
  { id: 'kim', name: 'Kimura' },
  { id: 'tri', name: 'Triangle' },
]
const notes = [{ technique_id: 'sp', ease: null, efficacy: 4, experience: null }, { technique_id: 'kim', ease: 3, efficacy: 5, experience: 4 }]
const parse = (text: string) => parseVoiceNote(text, techniques, notes, '2026-12-09')

describe('note de référence du PO', () => {
  const r = parse(PO_NOTE)
  it('séance du jour, super intense = 5/5, note de séance 4/5, durée non dite donc demandée', () => {
    expect(r.date).toBe('2026-12-09')
    expect(r.intensity).toBe(5)
    expect(r.rating).toBe(4)
    expect(r.durationMin).toBeNull()
  })
  it('reconnaît « Sao Paulo Pass » comme « Passage São Paulo », sans fausse détection', () => {
    expect(r.techniques.map((t) => t.id)).toEqual(['sp'])
  })
  it('changement de note : 4 → 3 sur l’axe nommé (Expérience), avec la phrase source', () => {
    expect(r.ratingChanges).toHaveLength(1)
    expect(r.ratingChanges[0]).toMatchObject({ techniqueId: 'sp', from: 4, to: 3, axis: 'experience', axisSource: 'dit' })
    expect(r.ratingChanges[0].quote).toMatch(/rétrograde mon score de 4 à 3/)
  })
  it('technique hors arsenal : la correction dictée est retenue (« paper shock, non, paper cut »), famille devinée', () => {
    expect(r.newTechniques).toEqual([{ name: 'Paper cut', family: 'Soumissions' }])
  })
  it('point positif extrait', () => {
    expect(r.highlights).toEqual(["j'étais pris sur le dos et on m'a pas soumis une fois que j'étais sur le dos"])
  })
  it('le texte dicté est conservé intact', () => {
    expect(r.transcript).toBe(PO_NOTE)
  })
})

describe('durée, date, intensité', () => {
  it.each([
    ['Séance de 1h30 ce soir.', 90], ['Une heure et demie de cours.', 90], ['90 minutes de drills.', 90],
    ['Deux heures, grosse séance.', 120], ['Une heure.', 60], ['1 h 15 de randoris', 75], ['45 min', 45],
  ])('« %s » → %i min', (text, minutes) => {
    expect(parse(text).durationMin).toBe(minutes)
  })
  it('« hier » : séance de la veille', () => {
    expect(parse('Hier soir, séance tranquille.').date).toBe('2026-12-08')
  })
  it('intensités dites', () => {
    expect(parse('Séance très intense').intensity).toBe(5)
    expect(parse('Séance intense').intensity).toBe(4)
    expect(parse('Séance tranquille').intensity).toBe(2)
    expect(parse('Séance').intensity).toBeNull()
  })
  it('une note de séance hors 1–5 est ignorée', () => {
    expect(parse('Je mets 7 sur 5').rating).toBeNull()
  })
})

describe('changements de note', () => {
  it('sans axe dit : axe dont la note actuelle vaut la valeur de départ', () => {
    expect(parse('Je baisse ma note de 4 à 3 sur Sao Paulo.').ratingChanges[0]).toMatchObject({ axis: 'efficacy', axisSource: 'note actuelle' })
  })
  it('hausse et axe dit (facilité)', () => {
    expect(parse('En facilité, je monte ma note de 3 à 4 sur le kimura.').ratingChanges[0]).toMatchObject({ techniqueId: 'kim', from: 3, to: 4, axis: 'ease' })
  })
  it('« je passe le triangle à 4 » : nouvelle note sans valeur de départ', () => {
    expect(parse('Je passe le triangle à 4 en efficacité.').ratingChanges[0]).toMatchObject({ techniqueId: 'tri', from: null, to: 4, axis: 'efficacy' })
  })
  it('technique inconnue : changement non appliqué mais signalé', () => {
    const r = parse('Je rétrograde mon score de 4 à 3 sur le berimbolo.')
    expect(r.ratingChanges).toEqual([])
    expect(r.unmatched).toEqual(['le berimbolo'])
  })
  it('« 4 sur 5 » n’est pas un changement de note', () => {
    expect(parse('Très bien, 4 sur 5.').ratingChanges).toEqual([])
  })
  it('valeurs hors bornes ignorées', () => {
    expect(parse('Je monte ma note de 5 à 6 sur le kimura.').ratingChanges).toEqual([])
  })
})

describe('techniques citées', () => {
  it('nom complet ou mots significatifs, sans accents ni ordre', () => {
    expect(parse('Bon travail sur kimura et triangle').techniques.map((t) => t.id)).toEqual(['kim', 'tri'])
    expect(parse('Des finitions depuis le 100 kg').techniques.map((t) => t.id)).toEqual(['f100'])
  })
  it('texte vide : rien proposé', () => {
    expect(parse('   ')).toMatchObject({ techniques: [], ratingChanges: [], newTechniques: [], highlights: [], intensity: null, rating: null, durationMin: null })
  })
})

// Correctif ESG-0061 (10/12) : la dictée Android ne ponctue pas ; l'analyse doit fonctionner quand même.
const PO_DICTATED = "ouais séance super intense on a retravaillé position 100 kg enfin en croix et ce qu'on a travaillé là c'est un étranglement qu'on appelle paper shock non paper cut super intéressant voilà principalement paper cut écoute après sur l'expérience j'ai eu du mal à repasser Sao Paulo c'est trop prévisible sur prise de main donc ça c'est un gradé qui me l'a dit donc je rétrograde mon score de 4 à 3 sur Sao Paulo pass ensuite parmi les trucs positifs c'est j'étais pris sur le dos et on m'a pas soumis une fois que j'étais sur le dos donc voilà petit compte rendu de la séance intense très bien 4 sur 5 voilà"

describe('dictée sans ponctuation (note du PO telle que dictée)', () => {
  const r = parse(PO_DICTATED)
  it('détecte Paper cut et sa famille', () => {
    expect(r.newTechniques).toEqual([{ name: 'Paper cut', family: 'Soumissions' }])
  })
  it('point positif, intensité, note de séance', () => {
    expect(r.highlights).toEqual(["j'étais pris sur le dos et on m'a pas soumis une fois que j'étais sur le dos"])
    expect([r.intensity, r.rating]).toEqual([5, 4])
  })
  it('changement de note avec une citation courte et l’axe dit', () => {
    expect(r.ratingChanges).toHaveLength(1)
    expect(r.ratingChanges[0]).toMatchObject({ techniqueId: 'sp', from: 4, to: 3, axis: 'experience' })
    expect(r.ratingChanges[0].quote).toBe('donc je rétrograde mon score de 4 à 3 sur Sao Paulo pass')
  })
})

describe('famille d’une nouvelle technique', () => {
  it('sans indice : famille inconnue, le combattant choisira', () => {
    expect(parse("on a vu une technique qu'on appelle le moulin").newTechniques).toEqual([{ name: 'Le moulin', family: null }])
  })
  it('indice dans le contexte : balayage = Renversements', () => {
    expect(parse("un balayage qu'on appelle le pendule").newTechniques).toEqual([{ name: 'Le pendule', family: 'Renversements' }])
  })
})

describe('Note audio — durées dictées en toutes lettres', () => {
  const d = (t: string) => parseVoiceNote(t, [], [], '2026-12-11').durationMin
  it.each([
    ['Séance d’une heure trente ce midi.', 90], ['Une heure trente minutes de cours.', 90], ['une heure 15', 75],
    ['Une heure quinze de drill', 75], ['une heure quarante-cinq', 105], ['une heure quarante cinq', 105], ['deux heures moins le quart', 105],
    ['1 h et demie', 90], ['1h et quart', 75], ['1h30, super.', 90], ['Une heure et demie.', 90], ['Une heure de drill.', 60], ['deux heures vingt', 140], ['90 minutes', 90],
  ])('« %s » → %i min', (t, m) => { expect(d(t)).toBe(m) })
})
