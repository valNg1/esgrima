// ESG-0038 — Import bulk des capsules depuis le fichier Excel ESGRIMA.
// Deux modes distincts : mise à jour des capsules existantes (par identifiant unique,
// seule la date d'apprentissage est écrite) et création de nouvelles capsules.
// Fonctions pures : la prévisualisation ne lit ni n'écrit rien en base.
import type { Technique, TechniqueDraft } from '../types'
import { FAMILIES } from './notesImport'
import { importEventKey } from './gifts'
import { excelSerialToIso, type Cell } from './xlsxReader'
import { EXCEL_IMPORT_TAG } from './weeklyActivity'

export const CAPSULE_IMPORT_HEADERS = ['Identifiant', 'N° d\'ordre', 'Nom de la technique', 'Famille technique', 'Date d\'apprentissage', 'Notes originales du PO'] as const
export const CAPSULE_SHEET = 'Capsules'
/** Tag des capsules créées par import Excel : leur date d'apprentissage fait foi (semaine, mois, calendrier). */
export const BULK_IMPORT_TAG = EXCEL_IMPORT_TAG

export type ImportMode = 'update' | 'create'
export interface CapsuleRow { line: number; id: string | null; name: string | null; family: string | null; dateIso: string | null; rawDate: Cell; note: string | null }
export interface LineIssue { line: number; message: string }
export interface DateIssue extends LineIssue { value: string }
export interface PlannedUpdate { line: number; id: string; name: string; from: string | null; to: string }
export interface PlannedCreation { line: number; draft: TechniqueDraft }
export interface ImportPlan {
  mode: ImportMode
  updates: PlannedUpdate[]
  unchanged: { line: number; id: string; name: string }[]
  creations: PlannedCreation[]
  duplicates: LineIssue[]
  invalidDates: DateIssue[]
  errors: LineIssue[]
  /** Lignes hors du mode choisi (avec identifiant en mode création, sans identifiant en mode mise à jour). */
  ignored: number
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()
const str = (c: Cell | undefined): string | null => (c === null || c === undefined ? null : String(c).trim() || null)

function isRealDate(y: number, m: number, d: number): boolean {
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/** Date de cellule → ISO, ou null si vide ; `undefined` si invalide. */
export function parseDateCell(c: Cell): string | null | undefined {
  if (c === null || c === '') return null
  if (typeof c === 'number') return c > 20000 && c < 80000 ? excelSerialToIso(c) : undefined
  const s = c.trim()
  if (!s) return null
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s)
  if (m) return isRealDate(+m[3], +m[2], +m[1]) ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : undefined
  m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(s)
  if (m) return isRealDate(+m[1], +m[2], +m[3]) ? `${m[1]}-${m[2]}-${m[3]}` : undefined
  if (/^\d+(\.\d+)?$/.test(s)) return parseDateCell(Number(s))
  return undefined
}

/** Lignes de l'onglet « Capsules » → lignes d'import (en-têtes contrôlés, lignes vides ignorées). */
export function sheetToCapsuleRows(rows: Cell[][]): CapsuleRow[] {
  const header = (rows[0] ?? []).slice(0, 6).map((h) => norm(String(h ?? '')))
  const expected = CAPSULE_IMPORT_HEADERS.map(norm)
  if (expected.some((h, i) => header[i] !== h)) {
    throw new Error(`Format non reconnu : la première ligne doit contenir les colonnes ${CAPSULE_IMPORT_HEADERS.map((h) => `« ${h} »`).join(', ')}.`)
  }
  const out: CapsuleRow[] = []
  rows.slice(1).forEach((r, i) => {
    if (!r.slice(0, 6).some((c) => str(c) !== null)) return
    const d = parseDateCell(r[4] ?? null)
    out.push({ line: i + 2, id: str(r[0]), name: str(r[2]), family: str(r[3]), dateIso: d ?? null, rawDate: r[4] ?? null, note: r[5] === null || r[5] === undefined ? null : String(r[5]) })
  })
  return out
}

function checkDate(row: CapsuleRow, today: string): { iso: string | null } | DateIssue {
  const raw = row.rawDate
  const iso = parseDateCell(raw)
  const shown = typeof raw === 'number' ? (iso ?? String(raw)) : String(raw ?? '').trim()
  if (iso === undefined) return { line: row.line, value: shown, message: `Date invalide : ${shown} (format attendu JJ/MM/AAAA).` }
  if (iso && iso > today) return { line: row.line, value: shown, message: `Date dans le futur : ${shown}.` }
  return { iso }
}

export function planCapsuleImport(rows: CapsuleRow[], existing: Technique[], mode: ImportMode, today: string): ImportPlan {
  const plan: ImportPlan = { mode, updates: [], unchanged: [], creations: [], duplicates: [], invalidDates: [], errors: [], ignored: 0 }
  const byId = new Map(existing.map((t) => [t.id, t]))
  const byName = new Map(existing.map((t) => [norm(t.name), t]))
  const seen = new Map<string, number>()

  for (const row of rows) {
    if (mode === 'update') {
      if (!row.id) { plan.ignored++; continue }
      if (seen.has(row.id)) { plan.duplicates.push({ line: row.line, message: `Identifiant déjà présent ligne ${seen.get(row.id)}.` }); continue }
      seen.set(row.id, row.line)
      const t = byId.get(row.id)
      if (!t) { plan.errors.push({ line: row.line, message: 'Identifiant inconnu : aucune capsule de ta bibliothèque ne porte cet identifiant.' }); continue }
      const d = checkDate(row, today)
      if ('message' in d) { plan.invalidDates.push(d); continue }
      // Date vide = inconnue : on ne l'efface jamais.
      if (!d.iso || d.iso === t.learned_on) plan.unchanged.push({ line: row.line, id: t.id, name: t.name })
      else plan.updates.push({ line: row.line, id: t.id, name: t.name, from: t.learned_on, to: d.iso })
      continue
    }
    if (row.id) { plan.ignored++; continue }
    if (!row.name) { plan.errors.push({ line: row.line, message: 'Nom de la technique manquant.' }); continue }
    const key = norm(row.name)
    const twin = byName.get(key)
    if (twin) { plan.duplicates.push({ line: row.line, message: `Doublon : « ${twin.name} » existe déjà dans ta bibliothèque.` }); continue }
    if (seen.has(key)) { plan.duplicates.push({ line: row.line, message: `Doublon : « ${row.name} » apparaît déjà ligne ${seen.get(key)}.` }); continue }
    const d = checkDate(row, today)
    if ('message' in d) { plan.invalidDates.push(d); continue }
    seen.set(key, row.line)
    const family = row.family ? FAMILIES.find((f) => norm(f) === norm(row.family!)) ?? null : null
    const unknownFamily = !!row.family && !family
    plan.creations.push({
      line: row.line,
      draft: {
        name: row.name,
        category: family,
        learned_on: d.iso,
        original_note: row.note,
        tags: [BULK_IMPORT_TAG],
        uncertain: unknownFamily,
        uncertainty_note: unknownFamily ? `Famille « ${row.family} » hors référentiel ESGRIMA — à valider par le PO.` : null,
        mastery: null,
      },
    })
  }
  return plan
}

export interface ApplyDeps {
  update: (id: string, patch: { learned_on: string }) => Promise<unknown>
  insert: (drafts: TechniqueDraft[]) => Promise<{ id: string }[]>
  offer: (eventKey: string) => unknown
}

/** Écrit le plan confirmé : date seule pour les mises à jour (rien d'autre n'est touché),
 *  insertion des créations, et un seul cadeau pour le lot créé (aucun pour des mises à jour). */
export async function applyCapsuleImport(plan: ImportPlan, deps: ApplyDeps): Promise<{ updated: number; created: number }> {
  for (const u of plan.updates) await deps.update(u.id, { learned_on: u.to })
  const created = plan.creations.length ? await deps.insert(plan.creations.map((c) => c.draft)) : []
  const key = importEventKey(created.map((c) => c.id))
  if (key) void deps.offer(key)
  return { updated: plan.updates.length, created: created.length }
}
