import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { todayIso } from '../lib/dates'
import { assessTechnique, insertRow, saveSessionReport, updateRow } from '../lib/api'
import { AXES, type AxisKey } from '../lib/evaluation'
import { parseVoiceNote, type VoiceNoteProposal } from '../lib/voiceNote'
import { MAIN_FAMILIES } from '../lib/families'
import { PageHeader } from '../components/ui'
import VoiceDictation from '../components/VoiceDictation'
import type { Technique, TechniqueAssessment, TrainingSession } from '../types'

/* ESG-0060 — Note audio de séance : la proposition n'écrit rien tant que le pratiquant n'a pas confirmé. */
type Draft = {
  date: string; duration: string; intensity: string; rating: string
  techniques: Record<string, boolean>; changes: { apply: boolean; axis: AxisKey }[]; create: Record<string, boolean>; family: Record<string, string>
}
type Done = { sessionId?: string; rated?: boolean; reported?: boolean; changes: Set<number>; created: Set<string> }

export default function VoiceNotePage() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques')
  const assessments = useRows<TechniqueAssessment>('assessments')
  const staff = useStaffIds()
  const [text, setText] = useState('')
  const [proposal, setProposal] = useState<VoiceNoteProposal | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [partial, setPartial] = useState(false)
  const done = useRef<Done>({ changes: new Set(), created: new Set() })
  const proposalRef = useRef<HTMLElement | null>(null)
  useEffect(() => { if (proposal) proposalRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }, [proposal])
  if (!member) return null
  const myTech = libraryTechniques(techniques.rows, member.user_id, staff)
  const current = new Map(assessments.rows.map((a) => [a.technique_id, a]))

  function analyse() {
    const p = parseVoiceNote(text, myTech, assessments.rows, todayIso())
    done.current = { changes: new Set(), created: new Set() }
    setSaved(false); setPartial(false); setError(null); setProposal(p)
    setDraft({
      date: p.date, duration: p.durationMin == null ? '' : String(p.durationMin), intensity: p.intensity == null ? '' : String(p.intensity),
      rating: p.rating == null ? '' : String(p.rating), techniques: Object.fromEntries(p.techniques.map((t) => [t.id, true])),
      changes: p.ratingChanges.map((c) => ({ apply: true, axis: c.axis })), create: Object.fromEntries(p.newTechniques.map((n) => [n.name, true])),
      family: Object.fromEntries(p.newTechniques.map((n) => [n.name, n.family ?? ''])),
    })
  }

  async function save() {
    if (!proposal || !draft) return
    setSaving(true); setError(null)
    try {
      const d = done.current
      if (!d.sessionId) {
        const session = await insertRow<TrainingSession>('sessions', {
          session_date: draft.date, session_type: 'cours', gi: 'gi', duration_min: Number(draft.duration),
          intensity: draft.intensity ? Number(draft.intensity) : null, rounds: null, notes: null,
          technique_ids: Object.entries(draft.techniques).filter(([, on]) => on).map(([id]) => id),
        })
        d.sessionId = session.id
      }
      if (!d.rated && draft.rating) { await updateRow('sessions', d.sessionId, { rating: Number(draft.rating), rated_at: new Date().toISOString() }); d.rated = true }
      if (!d.reported) { await saveSessionReport(d.sessionId, proposal.transcript, [], null); d.reported = true }
      for (const [i, change] of proposal.ratingChanges.entries()) {
        if (!draft.changes[i].apply || d.changes.has(i)) continue
        await assessTechnique(change.techniqueId, draft.changes[i].axis, change.to)
        d.changes.add(i)
      }
      for (const { name } of proposal.newTechniques) {
        if (!draft.create[name] || d.created.has(name)) continue
        await insertRow('techniques', { name, category: draft.family[name], description: `Fiche créée depuis la note audio du ${draft.date}.` })
        d.created.add(name)
      }
      setSaved(true)
      void techniques.reload(); void assessments.reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setPartial(done.current.sessionId != null)
    } finally { setSaving(false) }
  }

  const familyMissing = !!draft && !!proposal && proposal.newTechniques.some(({ name }) => draft.create[name] && !draft.family[name])
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  const label = (axis: AxisKey) => AXES.find((a) => a.key === axis)!.label

  return (
    <>
      <PageHeader title="Note audio de séance" subtitle="Raconte ta séance : ESGRIMA te propose la saisie, tu confirmes." />
      <section className="card space-y-3 p-4 sm:p-6">
        <VoiceDictation onText={(t) => setText((prev) => (prev ? `${prev} ${t}` : t))} />
        <label className="block text-sm text-ash">Ma note de séance
          <textarea className="input mt-1 min-h-40 text-base" lang="fr" autoCapitalize="sentences" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Ex. : Séance super intense, 1 h 30. On a travaillé… Je baisse ma note de 4 à 3 sur… Très bien, 4 sur 5." />
        </label>
        <button type="button" className="btn-primary" disabled={!text.trim() || techniques.loading || assessments.loading} onClick={analyse}>Analyser</button>
      </section>

      {proposal && draft && (
        <section ref={proposalRef} aria-label="Proposition à confirmer" className="card mt-4 scroll-mt-24 space-y-4 p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">Proposition à confirmer</h2>
          <p className="text-sm text-ash">Rien n’est enregistré avant ta confirmation. Corrige ce qui ne va pas.</p>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="text-sm text-ash">Date<input type="date" className="input mt-1" value={draft.date} onChange={(e) => set({ date: e.target.value })} /></label>
            <label className="text-sm text-ash">Durée (minutes)<input type="number" min={1} max={600} className="input mt-1" value={draft.duration} onChange={(e) => set({ duration: e.target.value })} /></label>
            <label className="text-sm text-ash">Intensité (1 à 5)
              <select className="input mt-1" value={draft.intensity} onChange={(e) => set({ intensity: e.target.value })}>
                <option value="">Non dite</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <label className="text-sm text-ash">Note de la séance (1 à 5)
              <select className="input mt-1" value={draft.rating} onChange={(e) => set({ rating: e.target.value })}>
                <option value="">Non dite</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          </div>
          {!draft.duration && <p className="text-sm text-gold-light">Indique la durée : elle compte pour tes heures et ton statut.</p>}

          <div>
            <h3 className="font-semibold text-bone">Techniques travaillées</h3>
            {proposal.techniques.length ? <ul className="mt-1 space-y-1">{proposal.techniques.map((t) => <li key={t.id}>
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.techniques[t.id] ?? false}
                onChange={(e) => set({ techniques: { ...draft.techniques, [t.id]: e.target.checked } })} />{t.name}</label></li>)}</ul>
              : <p className="text-sm text-ash">Aucune technique de ton arsenal reconnue.</p>}
          </div>

          {proposal.ratingChanges.length > 0 && <div className="space-y-2">
            <h3 className="font-semibold text-bone">Changements de note</h3>
            {proposal.ratingChanges.map((c, i) => {
              const axis = draft.changes[i].axis
              const now = current.get(c.techniqueId)?.[axis] ?? null
              return (
                <fieldset key={i} aria-label={`Changement de note · ${c.techniqueName}`} className="rounded-xl border border-line p-3 text-sm">
                  <label className="inline-flex items-center gap-2 font-semibold text-bone"><input type="checkbox" checked={draft.changes[i].apply}
                    onChange={(e) => set({ changes: draft.changes.map((x, j) => (j === i ? { ...x, apply: e.target.checked } : x)) })} />
                    Appliquer · {c.techniqueName} · {c.from ?? '—'} → {c.to}</label>
                  <label className="mt-2 flex items-center gap-2 text-ash">Axe
                    <select className="input w-auto" value={axis} onChange={(e) => set({ changes: draft.changes.map((x, j) => (j === i ? { ...x, axis: e.target.value as AxisKey } : x)) })}>
                      {AXES.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</select></label>
                  <p className="mt-1 text-ash">Note actuelle en {label(axis).toLowerCase()} : {now ?? 'aucune'}
                    {c.from != null && now !== c.from && ` (tu as dit « de ${c.from} ») : vérifie l’axe.`}</p>
                  <p className="mt-1 italic text-ash">« {c.quote} »</p>
                </fieldset>
              )
            })}
          </div>}

          {proposal.newTechniques.length > 0 && <div>
            <h3 className="font-semibold text-bone">Techniques absentes de ton arsenal</h3>
            <ul className="mt-1 space-y-2">{proposal.newTechniques.map(({ name }) => <li key={name} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.create[name] ?? false}
                onChange={(e) => set({ create: { ...draft.create, [name]: e.target.checked } })} />Créer la fiche « {name} »</label>
              {draft.create[name] && <label className="inline-flex items-center gap-2 text-sm text-ash">Famille
                <select aria-label={`Famille de « ${name} »`} className="input w-auto" value={draft.family[name] ?? ''}
                  onChange={(e) => set({ family: { ...draft.family, [name]: e.target.value } })}>
                  <option value="">Choisir…</option>{MAIN_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}</select></label>}
              {draft.create[name] && !draft.family[name] && <span className="w-full text-sm text-gold-light">Choisis la famille de « {name} » pour la ranger dans ton profil.</span>}
            </li>)}</ul>
          </div>}

          {proposal.highlights.length > 0 && <div>
            <h3 className="font-semibold text-bone">Points positifs</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-ash">{proposal.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>}
          {proposal.unmatched.length > 0 && <p className="text-sm text-ash">Non reconnu dans ton arsenal, aucune note modifiée : {proposal.unmatched.join(', ')}.</p>}

          <p className="text-xs text-ash">Le texte dicté sera enregistré tel quel comme compte rendu de la séance.</p>
          {error && <p role="alert" className="text-sm text-red-400">Enregistrement incomplet : {error}. Ta saisie est conservée.</p>}
          {saved ? <p role="status" className="text-emerald-400">Séance enregistrée ✓ · <Link to="/journal" className="underline">voir mes séances</Link> · <Link to="/" className="underline">mon profil</Link></p>
            : <button type="button" className="btn-primary" disabled={saving || !draft.duration || Number(draft.duration) <= 0 || familyMissing} onClick={() => void save()}>
                {saving ? 'Enregistrement…' : partial ? 'Réessayer' : 'Enregistrer'}</button>}
        </section>
      )}
    </>
  )
}
