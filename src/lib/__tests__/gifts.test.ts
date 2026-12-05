import { describe, it, expect } from 'vitest'
import { GIFT_CATEGORIES, categoryMeta, giftEventKey, parseGiftImport, IMPORT_COLUMNS } from '../gifts'

describe('catégories du référentiel', () => {
  it('reprend les 13 catégories validées par le PO', () => {
    expect(GIFT_CATEGORIES.map((c) => c.value)).toEqual(['anecdote', 'definition', 'vocabulaire', 'histoire', 'culture', 'arbitrage', 'explication', 'concept', 'livre', 'video', 'champion', 'ressource', 'exceptionnel'])
    expect(categoryMeta('vocabulaire').label).toBe('Vocabulaire portugais')
    expect(categoryMeta('inconnue').label).toBe('Découverte')
  })
})

describe('giftEventKey — une contribution = une clé stable', () => {
  it('construit une clé par type de contribution', () => {
    expect(giftEventKey('experience', 'e1')).toBe('experience:e1')
    expect(giftEventKey('video_rating', 'r1')).toBe('video_rating:r1')
  })
})

describe('parseGiftImport — format DT', () => {
  it('expose les colonnes documentées', () => {
    expect(IMPORT_COLUMNS).toEqual(['external_key', 'category', 'title', 'teaser', 'body', 'media_url', 'source_label', 'source_url', 'tags', 'families', 'status'])
  })
  it('lit un JSON (tableau d’objets)', () => {
    const r = parseGiftImport(JSON.stringify([{ external_key: 'voc-oss', category: 'vocabulaire', title: 'Oss', body: 'Salut des tatamis.', tags: ['salut'], status: 'valide' }]))
    expect(r.errors).toEqual([])
    expect(r.items[0]).toEqual({ external_key: 'voc-oss', category: 'vocabulaire', title: 'Oss', teaser: null, body: 'Salut des tatamis.', media_url: null, source_label: null, source_url: null, tags: ['salut'], families: [], status: 'valide' })
  })
  it('lit un CSV avec séparateur ; et listes séparées par |', () => {
    const csv = 'external_key;category;title;body;tags;families\n"ane-1";anecdote;"Le premier tatami";"Texte; avec point-virgule";histoire|brésil;Gardes|Soumissions'
    const r = parseGiftImport(csv)
    expect(r.errors).toEqual([])
    expect(r.items[0]).toMatchObject({ external_key: 'ane-1', body: 'Texte; avec point-virgule', tags: ['histoire', 'brésil'], families: ['Gardes', 'Soumissions'], status: 'brouillon' })
  })
  it('signale chaque ligne invalide sans bloquer les autres', () => {
    const r = parseGiftImport(JSON.stringify([
      { external_key: 'ok-1', category: 'livre', title: 'Livre', body: 'x' },
      { external_key: 'Bad Key', category: 'livre', title: 'x', body: 'x' },
      { external_key: 'k2', category: 'poème', title: 'x', body: 'x' },
      { external_key: 'k3', category: 'video', title: '', body: 'x', source_url: 'javascript:1' },
      { external_key: 'ok-1', category: 'livre', title: 'Doublon', body: 'x' },
    ]))
    expect(r.items.map((i) => i.external_key)).toEqual(['ok-1'])
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 4, 4, 5])
    expect(r.errors.map((e) => e.message).join(' ')).toMatch(/clé.*catégorie.*titre.*source_url.*en double/i)
  })
  it('refuse un fichier illisible', () => {
    expect(parseGiftImport('').errors[0].message).toMatch(/vide/i)
    expect(parseGiftImport('[{').errors[0].message).toMatch(/JSON/i)
  })
})

describe('DEC-010 — import massif', () => {
  it('une seule clé par import, stable quel que soit l’ordre de retour', async () => {
    const { importEventKey } = await import('../gifts')
    expect(importEventKey(['b-2', 'a-1', 'c-3'])).toBe('import:a-1')
    expect(importEventKey(['c-3', 'a-1'])).toBe('import:a-1')
  })
  it('aucune capsule créée (tout fusionné) : aucun cadeau', async () => {
    const { importEventKey } = await import('../gifts')
    expect(importEventKey([])).toBeNull()
  })
})
