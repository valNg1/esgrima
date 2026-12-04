import { useState, type FormEvent } from 'react'
import type { GiMode, Technique, TechniqueDraft } from '../types'
import { Field } from './ui'

const CATEGORIES = ['Soumission', 'Passage de garde', 'Renversement', 'Sortie / défense', 'Projection / amenée au sol', 'Prise de dos', 'Garde', 'Contrôle', 'Transition', 'Autre']

export default function TechniqueForm({ initial, onSubmit, onCancel }: { initial?: Technique; onSubmit: (d: TechniqueDraft) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState<TechniqueDraft>({
    name: initial?.name ?? '',
    category: initial?.category ?? null,
    technique_type: initial?.technique_type ?? null,
    position_start: initial?.position_start ?? null,
    position_end: initial?.position_end ?? null,
    gi: initial?.gi ?? 'both',
    description: initial?.description ?? null,
    steps: initial?.steps ?? null,
    key_points: initial?.key_points ?? null,
    video_url: initial?.video_url ?? null,
    tags: initial?.tags ?? [],
    mastery: initial?.mastery ?? 0,
  })
  const [busy, setBusy] = useState(false)
  const set = (k: keyof TechniqueDraft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value || null })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!d.name.trim()) return
    setBusy(true)
    try { await onSubmit({ ...d, name: d.name.trim() }) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Nom *"><input className="input" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field></div>
      <Field label="Catégorie">
        <select className="input" value={d.category ?? ''} onChange={set('category')}>
          <option value="">—</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Gi / No-gi">
        <select className="input" value={d.gi} onChange={(e) => setD({ ...d, gi: e.target.value as GiMode })}>
          <option value="both">Les deux</option><option value="gi">Gi</option><option value="nogi">No-gi</option>
        </select>
      </Field>
      <Field label="Position de départ"><input className="input" value={d.position_start ?? ''} onChange={set('position_start')} /></Field>
      <Field label="Position d'arrivée"><input className="input" value={d.position_end ?? ''} onChange={set('position_end')} /></Field>
      <div className="sm:col-span-2"><Field label="Description"><textarea className="input h-20" value={d.description ?? ''} onChange={set('description')} /></Field></div>
      <Field label="Étapes"><textarea className="input h-28" value={d.steps ?? ''} onChange={set('steps')} /></Field>
      <Field label="Points clés"><textarea className="input h-28" value={d.key_points ?? ''} onChange={set('key_points')} /></Field>
      <Field label="Vidéo (URL)"><input className="input" type="url" value={d.video_url ?? ''} onChange={set('video_url')} /></Field>
      <Field label="Tags (séparés par des virgules)"><input className="input" value={(d.tags ?? []).join(', ')} onChange={(e) => setD({ ...d, tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
      <Field label={`Maîtrise (${d.mastery ?? 0}/5)`}><input type="range" min={0} max={5} value={d.mastery ?? 0} onChange={(e) => setD({ ...d, mastery: Number(e.target.value) })} className="w-full accent-[var(--color-accent)]" /></Field>
      <div className="flex items-end justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Annuler</button>
        <button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </div>
    </form>
  )
}
