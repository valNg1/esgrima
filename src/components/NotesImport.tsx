import { useState } from 'react'
import type { NoteMerge, Technique, TechniqueDraft } from '../types'
import { detectDuplicates, parseTrainingNotes, type DraftWithDuplicate } from '../lib/notesImport'
import { Badge, ErrorText } from './ui'

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`

export default function NotesImport({ existing = [], onImport }: { existing?: Technique[]; onImport: (drafts: TechniqueDraft[], merges: NoteMerge[]) => Promise<void> }) {
  const [raw, setRaw] = useState('')
  const [items, setItems] = useState<DraftWithDuplicate[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function readFile(f: File | undefined) {
    if (!f) return
    setRaw(await f.text())
    setItems(null)
  }

  const fresh = items?.filter((i) => !i.duplicateOf && i.duplicateInBatch === null) ?? []
  const merges: NoteMerge[] = items?.filter((i) => i.duplicateOf).map((i) => ({ techniqueId: i.duplicateOf!.id, note: i.draft.original_note ?? i.draft.name })) ?? []
  const inBatch = items?.filter((i) => !i.duplicateOf && i.duplicateInBatch !== null) ?? []

  async function confirm() {
    if (!items) return
    setBusy(true)
    setError(null)
    try {
      const drafts = fresh.map((f) => {
        const extra = inBatch.filter((b) => b.duplicateInBatch === items.indexOf(f)).map((b) => b.draft.original_note)
        return extra.length ? { ...f.draft, original_note: [f.draft.original_note, ...extra].join('\n\n---\n\n') } : f.draft
      })
      await onImport(drafts, merges)
      setDone(`${plural(drafts.length, 'fiche')} importée${drafts.length > 1 ? 's' : ''}${merges.length ? `, ${merges.length} note${merges.length > 1 ? 's' : ''} fusionnée${merges.length > 1 ? 's' : ''}` : ''}. Notes originales conservées.`)
      setItems(null)
      setRaw('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const label = `Importer ${plural(fresh.length, 'fiche')}${merges.length ? ` · fusionner ${merges.length}` : ''}`
  return (
    <div className="space-y-4">
      <label className="block text-sm">Notes d'entraînement
        <textarea className="input mt-1 h-48 font-mono text-xs" value={raw} onChange={(e) => { setRaw(e.target.value); setItems(null); setDone(null) }}
          placeholder={'Une technique par bloc (ligne vide entre deux blocs, ou puces « - »).\nLa première ligne devient le nom ; tout le bloc est conservé tel quel.'} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".txt,.md,text/plain,text/markdown" aria-label="Fichier de notes" className="text-sm" onChange={(e) => void readFile(e.target.files?.[0])} />
        <button type="button" className="btn-secondary" onClick={() => { setDone(null); setItems(detectDuplicates(parseTrainingNotes(raw), existing)) }}>Analyser</button>
      </div>
      {items && !items.length && <p className="text-sm text-stone-500">Aucune note détectée.</p>}
      {items && items.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-stone-600">{plural(items.length, 'bloc')} · {plural(fresh.length, 'nouvelle fiche')} · {merges.length + inBatch.length} doublon(s) · {items.filter((i) => i.draft.uncertain).length} à valider</p>
          <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
            {items.map((it, i) => (
              <li key={i} className="p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{it.draft.name}</span>
                  {it.draft.category && <Badge tone="accent">{it.draft.category}</Badge>}
                  {it.draft.position_start && <Badge>{it.draft.position_start}</Badge>}
                  {it.draft.uncertain && <Badge tone="warn">À valider</Badge>}
                  {it.duplicateOf && <Badge tone="ok">Doublon de « {it.duplicateOf.name} » — note fusionnée</Badge>}
                  {!it.duplicateOf && it.duplicateInBatch !== null && <Badge tone="ok">Doublon dans l'import — fusionné</Badge>}
                </div>
                {it.draft.uncertainty_note && <p className="mt-1 text-xs text-amber-800">{it.draft.uncertainty_note}</p>}
              </li>
            ))}
          </ul>
          <button type="button" className="btn-primary" disabled={busy || (!fresh.length && !merges.length)} onClick={() => void confirm()}>{busy ? 'Import…' : label}</button>
        </div>
      )}
      <ErrorText error={error} />
      {done && <p role="status" className="text-sm text-emerald-800">{done}</p>}
    </div>
  )
}
