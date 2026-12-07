// ESG-0038 — Import bulk des capsules (Excel). Tests écrits avant l'implémentation.
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readXlsx, excelSerialToIso } from '../xlsxReader'
import { planCapsuleImport, sheetToCapsuleRows, applyCapsuleImport, CAPSULE_IMPORT_HEADERS, BULK_IMPORT_TAG } from '../capsuleImport'
import { importEventKey } from '../gifts'
import { capsuleDate } from '../weeklyActivity'
import { tech } from '../../test/fixtures'

const file = (name: string) => { const b = readFileSync(join(__dirname, '../../test/xlsx', name)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer }
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333', D = '55555555-5555-4555-8555-555555555555'
const existing = [
  tech({ id: A, name: 'Kimura', learned_on: '2026-12-03', tags: ['esg-0002'] }),
  tech({ id: B, name: 'Triangle', learned_on: null, tags: ['esg-0002'] }),
  tech({ id: C, name: 'Omoplata', learned_on: '2026-11-13', tags: ['esg-0002'] }),
  tech({ id: D, name: 'Armlock', learned_on: null }),
]
const TODAY = '2026-12-07'

describe('lecteur XLSX sans dépendance', () => {
  it('lit le fichier exporté pour le PO : onglet Capsules, en-têtes et 39 lignes', async () => {
    const book = await readXlsx(file('capsules-export.xlsx'))
    const sheet = book.find((s) => s.name === 'Capsules')!
    expect(sheet.rows[0]).toEqual([...CAPSULE_IMPORT_HEADERS])
    expect(sheet.rows.slice(1).filter((r) => r.some((c) => c !== null && c !== ''))).toHaveLength(39)
    expect(sheet.rows[1][0]).toBe('a45a15df-dcb8-4bc8-8228-1d157dd234e5')
    expect(sheet.rows[1][2]).toBe('Passage de garde fermée « classique »')
  })
  it('convertit les numéros de série Excel en dates ISO', () => {
    expect(excelSerialToIso(46332)).toBe('2026-11-06')
    expect(excelSerialToIso(45658)).toBe('2025-01-01')
  })
})

describe('export puis réimportation du fichier livré au PO', () => {
  it('39 capsules reconnues, dates inchangées, aucun doublon, aucune erreur', async () => {
    const sheet = (await readXlsx(file('capsules-export.xlsx'))).find((s) => s.name === 'Capsules')!
    const rows = sheetToCapsuleRows(sheet.rows)
    expect(rows).toHaveLength(39)
    const ids = rows.map((r) => r.id)
    expect(new Set(ids).size).toBe(39)
    const known = rows.map((r) => tech({ id: r.id!, name: r.name ?? 'x', learned_on: r.dateIso ?? null }))
    const plan = planCapsuleImport(rows, known, 'update', TODAY)
    expect(plan.updates).toHaveLength(0)
    expect(plan.unchanged).toHaveLength(39)
    expect(plan.duplicates).toHaveLength(0)
    expect(plan.invalidDates).toHaveLength(0)
    expect(plan.errors).toHaveLength(0)
    expect(rows.filter((r) => r.dateIso)).toHaveLength(20)
  })
})

describe('prévisualisation — mode mise à jour', () => {
  it('classe chaque ligne : mise à jour, inchangée, inconnue, doublon, date invalide', async () => {
    const sheet = (await readXlsx(file('capsules-cases.xlsx'))).find((s) => s.name === 'Capsules')!
    const plan = planCapsuleImport(sheetToCapsuleRows(sheet.rows), existing, 'update', TODAY)
    expect(plan.updates).toEqual([
      { line: 2, id: A, name: 'Kimura', from: '2026-12-03', to: '2026-11-20' },
      { line: 3, id: B, name: 'Triangle', from: null, to: '2026-11-15' },
    ])
    expect(plan.unchanged.map((u) => u.line)).toEqual([4])
    expect(plan.errors).toEqual([{ line: 5, message: 'Identifiant inconnu : aucune capsule de ta bibliothèque ne porte cet identifiant.' }])
    expect(plan.duplicates).toEqual([{ line: 6, message: 'Identifiant déjà présent ligne 2.' }])
    expect(plan.invalidDates).toEqual([{ line: 7, value: '31/02/2026', message: 'Date invalide : 31/02/2026 (format attendu JJ/MM/AAAA).' }])
    expect(plan.creations).toHaveLength(0)
    expect(plan.ignored).toBe(6)
  })
})

describe('prévisualisation — mode création', () => {
  it('crée les nouvelles techniques, sans doublon ni date inventée', async () => {
    const sheet = (await readXlsx(file('capsules-cases.xlsx'))).find((s) => s.name === 'Capsules')!
    const plan = planCapsuleImport(sheetToCapsuleRows(sheet.rows), existing, 'create', TODAY)
    expect(plan.creations.map((c) => [c.line, c.draft.name, c.draft.learned_on, c.draft.category])).toEqual([
      [8, 'Guillotine', '2026-12-01', 'Soumissions'],
      [13, 'De La Riva', null, 'Gardes'],
    ])
    expect(plan.creations[0].draft.original_note).toBe('note G')
    expect(plan.creations[0].draft.tags).toEqual([BULK_IMPORT_TAG])
    expect(plan.duplicates).toEqual([
      { line: 9, message: 'Doublon : « Kimura » existe déjà dans ta bibliothèque.' },
      { line: 10, message: 'Doublon : « Guillotine » apparaît déjà ligne 8.' },
    ])
    expect(plan.errors).toEqual([{ line: 11, message: 'Nom de la technique manquant.' }])
    expect(plan.invalidDates).toEqual([{ line: 12, value: '2099-01-01', message: 'Date dans le futur : 2099-01-01.' }])
    expect(plan.updates).toHaveLength(0)
    expect(plan.ignored).toBe(6)
  })
  it('famille hors référentiel : conservée vide et signalée « à valider »', () => {
    const plan = planCapsuleImport([{ line: 2, id: null, name: 'Kesa', family: 'Famille X', dateIso: null, rawDate: null, note: null }], [], 'create', TODAY)
    expect(plan.creations[0].draft.category).toBeNull()
    expect(plan.creations[0].draft.uncertain).toBe(true)
    expect(plan.creations[0].draft.uncertainty_note).toMatch(/Famille X/)
  })
})

describe('dates des capsules importées', () => {
  it('la date d’apprentissage importée positionne la capsule (semaine, mois, calendrier)', () => {
    expect(capsuleDate(tech({ id: 'n', name: 'n', learned_on: '2026-11-06', tags: [BULK_IMPORT_TAG], created_at: '2026-12-07T10:00:00Z' }))).toBe('2026-11-06')
  })
})

describe('écriture après confirmation', () => {
  const base = { mode: 'update' as const, unchanged: [], duplicates: [], invalidDates: [], errors: [], ignored: 0 }
  it('mise à jour : seule la date est écrite, aucun cadeau', async () => {
    const update = vi.fn().mockResolvedValue(undefined), insert = vi.fn(), offer = vi.fn()
    const r = await applyCapsuleImport({ ...base, updates: [{ line: 2, id: A, name: 'Kimura', from: null, to: '2026-11-20' }], creations: [] }, { update, insert, offer })
    expect(update).toHaveBeenCalledWith(A, { learned_on: '2026-11-20' })
    expect(insert).not.toHaveBeenCalled()
    expect(offer).not.toHaveBeenCalled()
    expect(r).toEqual({ updated: 1, created: 0 })
  })
  it('création : un seul cadeau pour l’ensemble du lot', async () => {
    const update = vi.fn(), offer = vi.fn()
    const insert = vi.fn().mockResolvedValue([{ id: 'z9' }, { id: 'a1' }])
    const drafts = [{ name: 'Guillotine' }, { name: 'De La Riva' }]
    const r = await applyCapsuleImport({ ...base, mode: 'create', updates: [], creations: drafts.map((d, i) => ({ line: i + 2, draft: d })) }, { update, insert, offer })
    expect(insert).toHaveBeenCalledWith(drafts)
    expect(offer).toHaveBeenCalledTimes(1)
    expect(offer).toHaveBeenCalledWith(importEventKey(['z9', 'a1']))
    expect(r).toEqual({ updated: 0, created: 2 })
  })
})
