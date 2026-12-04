import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { filterTechniques, masteryLabel, techniqueFacets } from '../lib/library'
import { formatDateFr } from '../lib/dates'
import type { CrossRef, GiMode, ReferenceTechnique, Technique, TechniqueDraft } from '../types'
import TechniqueForm from '../components/TechniqueForm'
import { Badge, Card, CardTitle, Empty, ErrorText, Loading, PageHeader } from '../components/ui'

export default function Library() {
  const { member } = useSession()
  const [params, setParams] = useSearchParams()
  const techniques = useRows<Technique>('techniques', 'name')
  const refs = useRows<ReferenceTechnique>('references', 'name')
  const cross = useRows<CrossRef>('crossRefs')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [gi, setGi] = useState<GiMode | ''>('')
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<Technique | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const uncertainOnly = params.get('incertaines') === '1'

  const mine = useMemo(() => techniques.rows.filter((t) => t.owner_id === member?.user_id), [techniques.rows, member])
  const list = filterTechniques(mine, { q, category: category || undefined, gi: gi || undefined, uncertainOnly })
  const facets = techniqueFacets(mine)
  const current = mine.find((t) => t.id === selected) ?? null
  const linked = current ? cross.rows.filter((c) => c.technique_id === current.id) : []

  async function run(fn: () => Promise<unknown>) {
    try { setError(null); await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  async function save(d: TechniqueDraft) {
    await run(async () => {
      const row = editing && editing !== 'new' ? await updateRow<Technique>('techniques', editing.id, d) : await insertRow<Technique>('techniques', d)
      await techniques.reload()
      setSelected(row.id)
      setEditing(null)
    })
  }

  return (
    <>
      <PageHeader title="Bibliothèque technique" subtitle="Tes fiches personnelles. Les notes originales sont conservées telles quelles." action={<button className="btn-primary" onClick={() => setEditing('new')}>Nouvelle technique</button>} />
      <ErrorText error={error} />
      {editing && (
        <Card className="mb-6">
          <CardTitle>{editing === 'new' ? 'Nouvelle technique' : `Modifier · ${editing.name}`}</CardTitle>
          <TechniqueForm initial={editing === 'new' ? undefined : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Card>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Rechercher (nom, note, tag)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Catégorie">
          <option value="">Toutes catégories</option>
          {facets.categories.map((c) => <option key={c.value} value={c.value}>{c.value} ({c.count})</option>)}
        </select>
        <select className="input w-auto" value={gi} onChange={(e) => setGi(e.target.value as GiMode | '')} aria-label="Gi">
          <option value="">Gi & No-gi</option><option value="gi">Gi</option><option value="nogi">No-gi</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={uncertainOnly} onChange={(e) => setParams(e.target.checked ? { incertaines: '1' } : {})} /> À valider uniquement</label>
      </div>
      {techniques.loading ? <Loading /> : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <p className="mb-2 text-xs text-stone-500">{list.length} / {mine.length} techniques</p>
            {list.length ? (
              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
                {list.map((t) => (
                  <li key={t.id}>
                    <button className={`w-full px-4 py-3 text-left hover:bg-stone-50 ${selected === t.id ? 'bg-accent/5' : ''}`} onClick={() => setSelected(t.id)}>
                      <span className="font-medium">{t.name}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {t.category && <Badge tone="accent">{t.category}</Badge>}
                        {t.position_start && <Badge>{t.position_start}</Badge>}
                        {t.uncertain && <Badge tone="warn">À valider</Badge>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>{mine.length ? 'Aucun résultat.' : 'Bibliothèque vide — crée une fiche ou importe tes notes (Administration).'}</Empty>}
          </div>
          <div>
            {current ? (
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl">{current.name}</h2>
                    <p className="text-sm text-stone-500">{[current.category, current.position_start && `${current.position_start}${current.position_end ? ` → ${current.position_end}` : ''}`, current.gi === 'both' ? 'Gi & No-gi' : current.gi === 'gi' ? 'Gi' : 'No-gi'].filter(Boolean).join(' · ')}</p>
                    <p className="text-xs text-stone-400">Maîtrise : {masteryLabel(current.mastery)} · mise à jour {formatDateFr(current.updated_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-secondary" onClick={() => setEditing(current)}>Modifier</button>
                    <button className="btn-secondary text-red-700" onClick={() => { if (window.confirm(`Supprimer « ${current.name} » ?`)) void run(async () => { await deleteRow('techniques', current.id); setSelected(null); await techniques.reload() }) }}>Supprimer</button>
                  </div>
                </div>
                {current.uncertain && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-medium">Interprétation à valider</p>
                    <p>{current.uncertainty_note ?? 'Interprétation technique incertaine.'}</p>
                    <button className="mt-2 underline" onClick={() => void run(async () => { await updateRow('techniques', current.id, { uncertain: false }); await techniques.reload() })}>Marquer comme validée</button>
                  </div>
                )}
                {current.description && <Section title="Description" text={current.description} />}
                {current.steps && <Section title="Étapes" text={current.steps} />}
                {current.key_points && <Section title="Points clés" text={current.key_points} />}
                {current.video_url && <p className="mt-4 text-sm"><a className="text-accent underline" href={current.video_url} target="_blank" rel="noreferrer">Voir la vidéo</a></p>}
                {current.original_note && (
                  <div className="mt-4">
                    <CardTitle>Note originale (conservée)</CardTitle>
                    <pre className="whitespace-pre-wrap rounded-lg bg-stone-50 p-3 font-mono text-xs text-stone-700">{current.original_note}</pre>
                  </div>
                )}
                <div className="mt-4">
                  <CardTitle>Correspondances référentiel</CardTitle>
                  {linked.length ? (
                    <ul className="text-sm">{linked.map((c) => <li key={c.id}>{refs.rows.find((r) => r.id === c.reference_id)?.name ?? '—'} <Badge>{c.relation}</Badge></li>)}</ul>
                  ) : <p className="text-sm text-stone-500">Aucune. Voir l'onglet Correspondances.</p>}
                </div>
                {current.tags.length > 0 && <p className="mt-4 flex flex-wrap gap-1">{current.tags.map((t) => <Badge key={t}>#{t}</Badge>)}</p>}
              </Card>
            ) : <Empty>Sélectionne une technique pour voir sa fiche.</Empty>}
          </div>
        </div>
      )}
    </>
  )
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-4">
      <CardTitle>{title}</CardTitle>
      <p className="whitespace-pre-wrap text-sm text-stone-800">{text}</p>
    </div>
  )
}
