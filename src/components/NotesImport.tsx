import { useState } from 'react'
import type { TechniqueDraft } from '../types'
import { parseTrainingNotes } from '../lib/notesImport'
import { Badge, ErrorText } from './ui'

export default function NotesImport({ onImport }: { onImport: (drafts: TechniqueDraft[]) => Promise<void> }) {
  const [raw, setRaw] = useState('')
  const [drafts, setDrafts] = useState<TechniqueDraft[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function readFile(f: File | undefined) {
    if (!f) return
    setRaw(await f.text())
    setDrafts(null)
  }

  async function confirm() {
    if (!drafts?.length) return
    setBusy(true)
    setError(null)
    try {
      await onImport(drafts)
      setDone(`${drafts.length} fiche${drafts.length > 1 ? 's' : ''} importée${drafts.length > 1 ? 's' : ''}. Notes originales conservées.`)
      setDrafts(null)
      setRaw('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const n = drafts?.length ?? 0
  return (
    <div className="space-y-4">
      <label className="block text-sm">Notes d'entraînement
        <textarea className="input mt-1 h-48 font-mono text-xs" value={raw} onChange={(e) => { setRaw(e.target.value); setDrafts(null); setDone(null) }}
          placeholder={'Une technique par bloc (ligne vide entre deux blocs, ou puces « - »).\nLa première ligne devient le nom ; tout le bloc est conservé tel quel.'} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".txt,.md,text/plain,text/markdown" aria-label="Fichier de notes" className="text-sm" onChange={(e) => void readFile(e.target.files?.[0])} />
        <button type="button" className="btn-secondary" onClick={() => { setDone(null); setDrafts(parseTrainingNotes(raw)) }}>Analyser</button>
      </div>
      {drafts && !drafts.length && <p className="text-sm text-stone-500">Aucune note détectée.</p>}
      {n > 0 && drafts && (
        <div className="space-y-3">
          <p className="text-sm text-stone-600">{n} fiche{n > 1 ? 's' : ''} détectée{n > 1 ? 's' : ''} · {drafts.filter((d) => d.uncertain).length} à valider</p>
          <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
            {drafts.map((d, i) => (
              <li key={i} className="p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{d.name}</span>
                  {d.category && <Badge tone="accent">{d.category}</Badge>}
                  {d.position_start && <Badge>{d.position_start}</Badge>}
                  {d.uncertain && <Badge tone="warn">À valider</Badge>}
                </div>
                {d.uncertainty_note && <p className="mt-1 text-xs text-amber-800">{d.uncertainty_note}</p>}
              </li>
            ))}
          </ul>
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void confirm()}>
            {busy ? 'Import…' : `Importer ${n} fiche${n > 1 ? 's' : ''}`}
          </button>
        </div>
      )}
      <ErrorText error={error} />
      {done && <p role="status" className="text-sm text-emerald-800">{done}</p>}
    </div>
  )
}
