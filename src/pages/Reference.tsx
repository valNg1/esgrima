/* ESG-0062 / ESG-0063 — Référentiel technique : corpus Base JJB et fiches ESGRIMA, consultables et filtrables.
   Le staff importe le corpus (idempotent), arbitre les rapprochements (sans fusion) et édite les fiches. */
import { referenceCoverage } from '../lib/referenceCoverage'
import { useMemo, useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { canManage } from '../lib/roles'
import { deleteRow, importReference, insertRow, updateRow, type ReferenceImportResult } from '../lib/api'
import { MAIN_FAMILIES } from '../lib/families'
import { BELTS, BELT_LABELS, EMPTY_FILTERS, UNKNOWN, describeRef, filterOptions, filterReferences, type ReferenceFilters } from '../lib/referenceFilters'
import { buildImportPayload, planReferenceImport } from '../lib/referenceImport'
import { AMBIGUOUS_CANDIDATES, BASEJJB_CORPUS, HISTORICAL_LINKS } from '../data/basejjbCorpus'
import type { CrossRef, ReferenceReview, ReferenceTechnique } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

type Draft = {
  name: string; aliases: string; kind: string; family: string; belt_level: string; pedagogical_step: string; position_start: string; position_end: string
  gi: string; fundamental: string; description: string; source_label: string; source_url: string
}
const EMPTY: Draft = { name: '', aliases: '', kind: 'technique', family: '', belt_level: '', pedagogical_step: '', position_start: '', position_end: '', gi: '', fundamental: '', description: '', source_label: '', source_url: '' }

function SelectFilter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold uppercase tracking-wider text-ash">
      {label}
      <select aria-label={label} className="input text-sm font-normal normal-case tracking-normal" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Tous</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}

export default function Reference() {
  const { member } = useSession()
  const staff = canManage(member?.role)
  const refs = useRows<ReferenceTechnique>('references', 'name')
  const cross = useRows<CrossRef>('crossRefs')
  const reviews = useRows<ReferenceReview>('referenceReviews', 'created_at')
  const [filters, setFilters] = useState<ReferenceFilters>(EMPTY_FILTERS)
  const [editing, setEditing] = useState<ReferenceTechnique | 'new' | null>(null)
  const [d, setD] = useState<Draft>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [report, setReport] = useState<ReferenceImportResult | null>(null)
  const [decided, setDecided] = useState<Record<string, ReferenceReview['status']>>({})

  const rows = refs.rows
  const coverage = referenceCoverage(rows, cross.rows.filter((link) => link.owner_id === member?.user_id))
  const list = useMemo(() => filterReferences(rows, filters), [rows, filters])
  const { positions } = useMemo(() => filterOptions(rows), [rows])
  const counts = {
    techniques: rows.filter((r) => (r.kind ?? 'technique') === 'technique').length,
    principles: rows.filter((r) => r.kind === 'principe').length,
    source: rows.filter((r) => r.source_family).length,
  }
  const byId = new Map(rows.map((r) => [r.id, r]))
  const pending = staff ? reviews.rows.filter((r) => (decided[r.id] ?? r.status) === 'a_arbitrer') : []
  const set = (k: keyof ReferenceFilters) => (v: string) => setFilters({ ...filters, [k]: v })

  async function runImport() {
    setImporting(true)
    setError(null)
    try {
      const existing = rows.map((r) => ({ id: r.id, name: r.name, aliases: r.aliases, canonical_key: r.canonical_key ?? null, source_url: r.source_url }))
      const plan = planReferenceImport(existing, BASEJJB_CORPUS, HISTORICAL_LINKS, AMBIGUOUS_CANDIDATES)
      setReport(await importReference(buildImportPayload(plan)))
      await Promise.all([refs.reload(), reviews.reload()])
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
    finally { setImporting(false) }
  }

  async function decide(review: ReferenceReview, status: ReferenceReview['status']) {
    try {
      setError(null)
      await updateRow('referenceReviews', review.id, { status, resolved_by: member?.user_id ?? null, resolved_at: new Date().toISOString() })
      setDecided({ ...decided, [review.id]: status })
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }

  function open(r: ReferenceTechnique | 'new') {
    setEditing(r)
    setD(r === 'new' ? EMPTY : {
      name: r.name, aliases: r.aliases.join(', '), kind: r.kind ?? 'technique', family: r.family ?? '', belt_level: r.belt_level ?? '',
      pedagogical_step: r.pedagogical_step ? String(r.pedagogical_step) : '', position_start: r.position_start ?? '', position_end: r.position_end ?? '',
      gi: r.gi ?? '', fundamental: r.fundamental == null ? '' : r.fundamental ? 'oui' : 'non', description: r.description ?? '',
      source_label: r.source_label ?? '', source_url: r.source_url ?? '',
    })
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const row = {
      name: d.name.trim(), aliases: d.aliases.split(',').map((s) => s.trim()).filter(Boolean), kind: d.kind,
      family: d.kind === 'principe' ? null : d.family || null, belt_level: d.belt_level || null,
      pedagogical_step: d.pedagogical_step ? Number(d.pedagogical_step) : null, position_start: d.position_start || null, position_end: d.position_end || null,
      gi: d.gi || null, fundamental: d.fundamental === '' ? null : d.fundamental === 'oui', description: d.description || null,
      source_label: d.source_label || null, source_url: d.source_url || null,
    }
    try {
      setError(null)
      if (editing === 'new') await insertRow('references', row)
      else if (editing) await updateRow('references', editing.id, row)
      setEditing(null)
      await refs.reload()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }
  const f = (k: keyof Draft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  const plural = (n: number, s: string) => `${n} ${s}${n > 1 ? 's' : ''}`

  return (
    <>
      <PageHeader title="Référentiel technique" subtitle="Corpus pédagogique Base JJB et fiches ESGRIMA. Descriptions rédigées par ESGRIMA ; la fiche source reste accessible par son lien."
        action={staff ? <button className="btn-primary" onClick={() => open('new')}>Ajouter une entrée</button> : undefined} />
      <ErrorText error={error} />
      {!refs.loading && (
        <p className="mb-4 text-sm text-stone-600">
          {plural(rows.length, 'fiche')} · {plural(counts.techniques, 'technique')} évaluable{counts.techniques > 1 ? 's' : ''} · {plural(counts.principles, 'principe')} pédagogique{counts.principles > 1 ? 's' : ''} (non évalué{counts.principles > 1 ? 's' : ''}) · {counts.source} issues de Base JJB
        </p>
      )}

      {staff && (
        <Card className="mb-6">
          <CardTitle>Import du corpus</CardTitle>
          <p className="mb-3 text-sm">Import idempotent : une fiche déjà présente n'est jamais dupliquée ; noms et descriptions existants ne sont jamais réécrits.</p>
          <button className="btn-secondary" disabled={importing} onClick={() => void runImport()}>{importing ? 'Import en cours…' : 'Importer ou mettre à jour le corpus Base JJB'}</button>
          {report && (
            <p role="status" className="mt-3 text-sm font-medium">
              {report.inserted} ajoutée(s) · {report.linked} rattachée(s) · {report.updated} mise(s) à jour · {report.unchanged} inchangée(s) · {report.open_reviews} rapprochement(s) à arbitrer
            </p>
          )}
        </Card>
      )}

      {staff && !reviews.loading && !reviews.error && reviews.rows.length > 0 && (
        <section aria-label="Rapprochements à arbitrer" className="mb-6 rounded-2xl border border-gold/60 bg-gold/10 p-5">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-gold-light">Rapprochements à arbitrer ({pending.length})</h2>
          <p className="mb-3 text-sm">La décision est enregistrée ; aucune fiche n'est fusionnée ni supprimée.</p>
          {pending.length ? (
            <ul className="space-y-3">
              {pending.map((rv) => (
                <li key={rv.id} className="rounded-xl border border-line bg-carbon/60 p-3 text-sm">
                  <p className="font-semibold">{byId.get(rv.reference_id ?? '')?.name ?? rv.canonical_key}</p>
                  <p className="text-stone-600">Fiche existante : {rv.candidate_ids.map((id) => byId.get(id)?.name ?? id).join(', ')}</p>
                  <p className="mt-1 text-stone-500">{rv.reason}</p>
                  <p className="mt-1"><strong>Proposition : {rv.proposed_status === 'meme_technique' ? 'même technique' : rv.proposed_status === 'distinctes' ? 'techniques distinctes' : 'aucune, arbitrage requis'}</strong>{rv.proposal ? ` — ${rv.proposal}` : ''}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {rv.proposed_status && <button className="btn-primary text-xs" onClick={() => void decide(rv, rv.proposed_status as ReferenceReview['status'])}>Valider la proposition</button>}
                    <button className="btn-secondary text-xs" onClick={() => void decide(rv, 'meme_technique')}>Même technique</button>
                    <button className="btn-secondary text-xs" onClick={() => void decide(rv, 'distinctes')}>Techniques distinctes</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm">Aucun rapprochement en attente.</p>}
        </section>
      )}

      {rows.length > 0 && !cross.loading && !cross.error && (
        <Card className="mb-6">
          <CardTitle>Couverture de mon arsenal</CardTitle>
          <p className="mb-3 text-sm">Entrées reliées à une technique de ton arsenal par une correspondance enregistrée.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {([['Par rubrique', coverage.families], ['Par position', coverage.positions]] as const).map(([label, groups]) => (
              <section key={label}>
                <h3 className="font-semibold">{label}</h3>
                <dl className="mt-2 space-y-1">
                  {groups.map((group) => <div key={group.name} className="flex items-center justify-between gap-2 text-sm">
                    <dt>{group.name}</dt><dd className="tabular-nums">{group.matched} / {group.total}</dd>
                  </div>)}
                </dl>
              </section>
            ))}
          </div>
        </Card>
      )}

      {editing && staff && (
        <Card className="mb-6">
          <CardTitle>{editing === 'new' ? 'Nouvelle entrée' : `Modifier · ${editing.name}`}</CardTitle>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <Field label="Nom *"><input className="input" required value={d.name} onChange={f('name')} /></Field>
            <Field label="Alias (virgules)"><input className="input" value={d.aliases} onChange={f('aliases')} /></Field>
            <Field label="Type"><select className="input" value={d.kind} onChange={f('kind')}><option value="technique">Technique</option><option value="principe">Principe</option></select></Field>
            <Field label="Famille ESGRIMA"><select className="input" value={d.family} onChange={f('family')} disabled={d.kind === 'principe'}><option value="">Inconnue</option>{MAIN_FAMILIES.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <Field label="Grade pédagogique"><select className="input" value={d.belt_level} onChange={f('belt_level')}><option value="">Inconnu</option>{BELTS.map((b) => <option key={b} value={b}>{BELT_LABELS[b]}</option>)}</select></Field>
            <Field label="Étape (1 à 5)"><select className="input" value={d.pedagogical_step} onChange={f('pedagogical_step')}><option value="">Inconnue</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
            <Field label="Position de départ"><input className="input" value={d.position_start} onChange={f('position_start')} /></Field>
            <Field label="Position d'arrivée"><input className="input" value={d.position_end} onChange={f('position_end')} /></Field>
            <Field label="Gi / No-Gi"><select className="input" value={d.gi} onChange={f('gi')}><option value="">Inconnu</option><option value="gi">Gi</option><option value="nogi">No-Gi</option><option value="both">Gi et No-Gi</option></select></Field>
            <Field label="Fondamental"><select className="input" value={d.fundamental} onChange={f('fundamental')}><option value="">Inconnu</option><option value="oui">Fondamental</option><option value="non">Complémentaire</option></select></Field>
            <Field label="Source (libellé)"><input className="input" value={d.source_label} onChange={f('source_label')} /></Field>
            <Field label="Source (URL)"><input className="input" type="url" value={d.source_url} onChange={f('source_url')} /></Field>
            <div className="sm:col-span-2"><Field label="Description (reformulée, jamais copiée)"><textarea className="input h-24" value={d.description} onChange={f('description')} /></Field></div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn-primary">Enregistrer</button>
            </div>
          </form>
        </Card>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold uppercase tracking-wider text-ash lg:col-span-4">
          Rechercher
          <input className="input text-sm font-normal normal-case tracking-normal" placeholder="Nom ou alias…" value={filters.q} onChange={(e) => set('q')(e.target.value)} aria-label="Rechercher" />
        </label>
        <SelectFilter label="Type" value={filters.kind} onChange={set('kind')} options={[['technique', 'Techniques'], ['principe', 'Principes']]} />
        <SelectFilter label="Famille" value={filters.family} onChange={set('family')} options={[...MAIN_FAMILIES.map((m): [string, string] => [m, m]), [UNKNOWN, 'Inconnue']]} />
        <SelectFilter label="Grade" value={filters.belt} onChange={set('belt')} options={[...BELTS.map((b): [string, string] => [b, BELT_LABELS[b]]), [UNKNOWN, 'Inconnu']]} />
        <SelectFilter label="Position de départ" value={filters.position} onChange={set('position')} options={[...positions.map((p): [string, string] => [p, p]), [UNKNOWN, 'Inconnue']]} />
        <SelectFilter label="Gi / No-Gi" value={filters.gi} onChange={set('gi')} options={[['gi', 'Gi'], ['nogi', 'No-Gi'], ['both', 'Gi et No-Gi'], [UNKNOWN, 'Inconnu']]} />
        <SelectFilter label="Fondamental" value={filters.fundamental} onChange={set('fundamental')} options={[['fondamental', 'Fondamental'], ['complementaire', 'Complémentaire'], [UNKNOWN, 'Inconnu']]} />
      </div>

      {refs.loading ? <Loading /> : list.length ? (
        <>
          <p className="mb-2 text-xs text-stone-500">{plural(list.length, 'fiche')} affichée{list.length > 1 ? 's' : ''}</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {list.map((r) => {
              const info = describeRef(r)
              const links = cross.rows.filter((c) => c.reference_id === r.id).length
              return (
                <li key={r.id}>
                  <article aria-label={r.name} className="h-full rounded-xl border border-line bg-panel p-4 text-sm">
                    <header className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-semibold">{r.name}</h3>
                      <Badge tone={r.kind === 'principe' ? 'accent' : 'neutral'}>{r.kind === 'principe' ? 'Principe' : 'Technique'}</Badge>
                    </header>
                    {r.aliases.length > 0 && <p className="text-xs text-stone-500">{r.aliases.join(', ')}</p>}
                    <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      {[info.family, info.grade, info.positions, info.gi, info.fundamental].map((t) => (
                        <li key={t} className={`rounded-full border px-2 py-0.5 ${/inconnu|à valider/i.test(t) ? 'border-dashed border-gold/60 text-gold-light' : 'border-line bg-panel text-bone'}`}>{t}</li>
                      ))}
                    </ul>
                    {r.description && <p className="mt-2 text-stone-700">{r.description}</p>}
                    {(r.related_ids ?? []).length > 0 && <p className="mt-1 text-xs text-ash">Associée à : {(r.related_ids ?? []).map((id) => byId.get(id)?.name).filter(Boolean).join(', ')}</p>}
                    <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                      <span>
                        {r.source_url ? <a className="text-accent underline" href={r.source_url} target="_blank" rel="noreferrer">{info.origin} ↗</a> : info.origin}
                        {links > 0 && ` · ${plural(links, 'correspondance')}`}
                      </span>
                      {staff && (
                        <span className="whitespace-nowrap">
                          <button className="underline" onClick={() => open(r)}>Modifier</button>
                          <button className="ml-3 text-red-700 underline" onClick={() => { if (window.confirm(`Supprimer « ${r.name} » du référentiel ?`)) void deleteRow('references', r.id).then(refs.reload).catch((e: Error) => setError(e.message)) }}>Supprimer</button>
                        </span>
                      )}
                    </footer>
                  </article>
                </li>
              )
            })}
          </ul>
        </>
      ) : <Empty>{rows.length ? 'Aucune fiche ne correspond à ces filtres.' : staff ? 'Référentiel vide. Lance l\'import du corpus ou ajoute une entrée.' : 'Référentiel en cours de constitution.'}</Empty>}
    </>
  )
}
