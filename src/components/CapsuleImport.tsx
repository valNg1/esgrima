import { useState, type ChangeEvent } from 'react'
import type { Technique } from '../types'
import { readXlsx } from '../lib/xlsxReader'
import { CAPSULE_SHEET, planCapsuleImport, sheetToCapsuleRows, type CapsuleRow, type ImportMode, type ImportPlan, type LineIssue } from '../lib/capsuleImport'
import { formatDateFr, todayIso } from '../lib/dates'

// ESG-0038 — Import Excel des capsules (administration).
// Lecture locale du fichier, prévisualisation, puis écriture uniquement après confirmation.

export interface ApplyResult { updated: number; created: number }
interface Props { existing: Technique[]; onApply: (plan: ImportPlan) => Promise<ApplyResult> }

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
const fr = (iso: string | null) => (iso ? formatDateFr(iso) : 'non renseignée')

function Issues({ title, items }: { title: string; items: LineIssue[] }) {
  if (!items.length) return null
  return (
    <div>
      <p className="font-semibold text-blood">{title}</p>
      <ul className="mt-1 space-y-0.5 text-xs text-ash">{items.map((i) => <li key={`${i.line}-${i.message}`}>Ligne {i.line} — {i.message}</li>)}</ul>
    </div>
  )
}

export default function CapsuleImport({ existing, onApply }: Props) {
  const [mode, setMode] = useState<ImportMode>('update')
  const [rows, setRows] = useState<CapsuleRow[] | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const plan = rows ? planCapsuleImport(rows, existing, mode, todayIso()) : null
  const writes = plan ? plan.updates.length + plan.creations.length : 0

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    setError(null); setDone(null); setRows(null)
    if (!file) return
    try {
      const buf = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : await new Response(file).arrayBuffer()
      const book = await readXlsx(buf)
      const sheet = book.find((s) => s.name === CAPSULE_SHEET) ?? book[0]
      if (!sheet) throw new Error('Le classeur ne contient aucun onglet.')
      setRows(sheetToCapsuleRows(sheet.rows))
      setFileName(file.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function confirm() {
    if (!plan || !writes) return
    setBusy(true); setError(null)
    try {
      const r = await onApply(plan)
      const parts = [r.updated ? plural(r.updated, 'capsule mise à jour', 'capsules mises à jour') : '', r.created ? plural(r.created, 'capsule créée', 'capsules créées') : ''].filter(Boolean)
      setDone(`${parts.join(' · ') || 'Aucune modification'}. Ressources, vidéos, notes, évaluations et associations conservées.`)
      setRows(null); setFileName(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-3 text-sm">
      <fieldset className="flex flex-wrap gap-4">
        <legend className="sr-only">Mode d’import</legend>
        <label className="flex items-center gap-2"><input type="radio" name="capsule-import-mode" checked={mode === 'update'} onChange={() => setMode('update')} />Mise à jour des capsules existantes</label>
        <label className="flex items-center gap-2"><input type="radio" name="capsule-import-mode" checked={mode === 'create'} onChange={() => setMode('create')} />Création de nouvelles capsules</label>
      </fieldset>
      <p className="text-xs text-ash">
        {mode === 'update'
          ? 'Les lignes sont reliées aux capsules par leur Identifiant. Seule la date d’apprentissage est écrite ; une date vide n’efface rien. Aucun cadeau n’est généré.'
          : 'Les lignes sans Identifiant créent de nouvelles capsules dans ta bibliothèque. Un seul cadeau est offert pour l’ensemble du lot.'}
      </p>
      <label className="block">
        <span className="mb-1 block font-semibold text-bone">Fichier Excel (.xlsx, onglet « Capsules »)</span>
        <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={onFile} className="block w-full text-sm text-ash" />
      </label>
      {error && <p role="alert" className="text-blood">{error}</p>}
      {done && <p role="status" className="text-emerald-400">{done}</p>}

      {plan && (
        <section aria-label="Prévisualisation de l’import" className="space-y-3 rounded-xl border border-line bg-coal p-4">
          <p className="text-xs text-ash">{fileName} · {plural(rows!.length, 'ligne lue', 'lignes lues')}</p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {mode === 'update'
              ? <><li>{plural(plan.updates.length, 'capsule à mettre à jour', 'capsules à mettre à jour')}</li><li>{plural(plan.unchanged.length, 'capsule inchangée', 'capsules inchangées')}</li></>
              : <li>{plural(plan.creations.length, 'nouvelle capsule', 'nouvelles capsules')}</li>}
            <li>{plural(plan.duplicates.length, 'doublon', 'doublons')}</li>
            <li>{plural(plan.invalidDates.length, 'date invalide', 'dates invalides')}</li>
            <li>{plural(plan.errors.length, 'erreur', 'erreurs')}</li>
            {plan.ignored > 0 && <li className="text-ash">{plural(plan.ignored, 'ligne hors de ce mode', 'lignes hors de ce mode')}</li>}
          </ul>
          {plan.updates.length > 0 && (
            <div>
              <p className="font-semibold text-bone">Mises à jour</p>
              <ul className="mt-1 space-y-0.5 text-xs text-ash">{plan.updates.map((u) => <li key={u.id}>Ligne {u.line} — {u.name} : {fr(u.from)} → {fr(u.to)}</li>)}</ul>
            </div>
          )}
          {plan.creations.length > 0 && (
            <div>
              <p className="font-semibold text-bone">Nouvelles capsules</p>
              <ul className="mt-1 space-y-0.5 text-xs text-ash">{plan.creations.map((c) => <li key={c.line}>Ligne {c.line} — {c.draft.name} · {c.draft.category ?? 'famille à valider'} · {fr(c.draft.learned_on ?? null)}</li>)}</ul>
            </div>
          )}
          <Issues title="Doublons (non importés)" items={plan.duplicates} />
          <Issues title="Dates invalides (lignes non importées)" items={plan.invalidDates} />
          <Issues title="Erreurs (lignes non importées)" items={plan.errors} />
          {writes > 0
            ? <button type="button" className="gold rounded-full px-5 py-2 font-semibold" disabled={busy} onClick={() => void confirm()}>
                Confirmer : {mode === 'update' ? plural(plan.updates.length, 'mise à jour', 'mises à jour') : plural(plan.creations.length, 'création', 'créations')}
              </button>
            : <p className="text-ash">Aucune modification à enregistrer.</p>}
        </section>
      )}
    </div>
  )
}
