import { useState, type FormEvent } from 'react'
import type { GiMode, Technique, TechniqueDraft, TechniqueKind } from '../types'
import { FAMILIES } from '../lib/notesImport'
import { MASTERY_LEVELS } from '../lib/library'
import { Field } from './ui'

const KINDS: Record<TechniqueKind, string> = { technique: 'Technique', variante: 'Variante', drill: 'Drill', enchainement: 'Enchaînement' }

export default function TechniqueForm({ initial, techniques = [], onSubmit, onCancel }: { initial?: Technique; techniques?: Technique[]; onSubmit: (d: TechniqueDraft) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState<TechniqueDraft>({
    name: initial?.name ?? '',
    name_en: initial?.name_en ?? null,
    name_pt: initial?.name_pt ?? null,
    category: initial?.category ?? null,
    technique_type: initial?.technique_type ?? 'technique',
    parent_id: initial?.parent_id ?? null,
    position_start: initial?.position_start ?? null,
    position_end: initial?.position_end ?? null,
    gi: initial?.gi ?? null,
    description: initial?.description ?? null,
    steps: initial?.steps ?? null,
    key_points: initial?.key_points ?? null,
    variants: initial?.variants ?? null,
    opponent_reactions: initial?.opponent_reactions ?? null,
    learned_on: initial?.learned_on ?? null,
    teacher: initial?.teacher ?? null,
    video_url: initial?.video_url ?? null,
    tags: initial?.tags ?? [],
    mastery: initial?.mastery ?? null,
  })
  const [busy, setBusy] = useState(false)
  const set = (k: keyof TechniqueDraft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value || null })
  const others = techniques.filter((t) => t.id !== initial?.id).sort((a, b) => a.name.localeCompare(b.name, 'fr'))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!d.name.trim()) return
    setBusy(true)
    try { await onSubmit({ ...d, name: d.name.trim() }) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <Field label="Nom français *"><input className="input" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>
      <Field label="Nom anglais"><input className="input" value={d.name_en ?? ''} onChange={set('name_en')} /></Field>
      <Field label="Nom portugais"><input className="input" value={d.name_pt ?? ''} onChange={set('name_pt')} /></Field>
      <Field label="Famille">
        <select className="input" value={d.category ?? ''} onChange={set('category')}>
          <option value="">—</option>
          {FAMILIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Type">
        <select className="input" value={d.technique_type ?? ''} onChange={set('technique_type')}>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="Variante de">
        <select className="input" value={d.parent_id ?? ''} onChange={set('parent_id')}>
          <option value="">—</option>
          {others.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Position de départ"><input className="input" value={d.position_start ?? ''} onChange={set('position_start')} /></Field>
      <Field label="Position d'arrivée"><input className="input" value={d.position_end ?? ''} onChange={set('position_end')} /></Field>
      <Field label="Gi / No-Gi">
        <select className="input" value={d.gi ?? ''} onChange={(e) => setD({ ...d, gi: (e.target.value || null) as GiMode | null })}>
          <option value="">Non précisé</option><option value="gi">Gi</option><option value="nogi">No-Gi</option><option value="both">Les deux</option>
        </select>
      </Field>
      <Field label="Date d'apprentissage"><input className="input" type="date" value={d.learned_on ?? ''} onChange={set('learned_on')} /></Field>
      <Field label="Enseignant"><input className="input" value={d.teacher ?? ''} onChange={set('teacher')} /></Field>
      <Field label="Niveau de maîtrise">
        <select className="input" value={d.mastery ?? ''} onChange={(e) => setD({ ...d, mastery: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Non évalué</option>
          {MASTERY_LEVELS.map((l, i) => <option key={l} value={i + 1}>{i + 1}. {l}</option>)}
        </select>
      </Field>
      <div className="sm:col-span-3"><Field label="Description"><textarea className="input h-20" value={d.description ?? ''} onChange={set('description')} /></Field></div>
      <Field label="Étapes techniques"><textarea className="input h-28" value={d.steps ?? ''} onChange={set('steps')} /></Field>
      <Field label="Points de vigilance"><textarea className="input h-28" value={d.key_points ?? ''} onChange={set('key_points')} /></Field>
      <Field label="Variantes"><textarea className="input h-28" value={d.variants ?? ''} onChange={set('variants')} /></Field>
      <div className="sm:col-span-2"><Field label="Réactions de l'adversaire"><textarea className="input h-16" value={d.opponent_reactions ?? ''} onChange={set('opponent_reactions')} /></Field></div>
      <Field label="Vidéo (URL)"><input className="input" type="url" value={d.video_url ?? ''} onChange={set('video_url')} /></Field>
      <div className="sm:col-span-2"><Field label="Techniques associées">
        <select multiple className="input h-28" value={d.related_ids ?? initial?.related_ids ?? []} onChange={(e) => setD({ ...d, related_ids: [...e.target.selectedOptions].map((o) => o.value) })}>
          {others.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field></div>
      <Field label="Tags (virgules)"><input className="input" value={(d.tags ?? []).join(', ')} onChange={(e) => setD({ ...d, tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
      <p className="text-xs text-stone-500 sm:col-span-3">La note originale n'est pas modifiable ici : elle reste conservée telle quelle.</p>
      <div className="flex items-end justify-end gap-2 sm:col-span-3">
        <button type="button" className="btn-secondary" onClick={onCancel}>Annuler</button>
        <button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </div>
    </form>
  )
}
