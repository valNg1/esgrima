import { useStaffIds } from '../hooks/useStaffIds'
import { isOwner, libraryTechniques } from '../lib/sharing'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { useGifts } from '../components/GiftProvider'
import { giftEventKey } from '../lib/gifts'
import { filterTechniques, masteryLabel, MASTERY_LEVELS, relatedTechniques, techniqueFacets } from '../lib/library'
import { formatDateFr } from '../lib/dates'
import { giLabel, kindLabel } from '../lib/labels'
import type { ChainLink, CrossRef, Experience, GiMode, Lesson, ReferenceTechnique, Technique, TechniqueDraft, TrainingSession } from '../types'
import TechniqueForm from '../components/TechniqueForm'
import TechniqueCalendar from '../components/TechniqueCalendar'
import { todayIso } from '../lib/dates'
import { Badge, Card, CardTitle, Empty, ErrorText, Loading, PageHeader } from '../components/ui'

export default function Library() {
  const { member } = useSession()
  const [params, setParams] = useSearchParams()
  const techniques = useRows<Technique>('techniques', 'name')
  const refs = useRows<ReferenceTechnique>('references', 'name')
  const cross = useRows<CrossRef>('crossRefs')
  const chains = useRows<ChainLink>('chains')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const lessons = useRows<Lesson>('lessons', 'planned_date', false)
  const experiences = useRows<Experience>('experiences')
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [position, setPosition] = useState('')
  const [mastery, setMastery] = useState('')
  const [gi, setGi] = useState<GiMode | ''>('')
  const [editing, setEditing] = useState<Technique | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const uncertainOnly = params.get('incertaines') === '1'
  const selected = params.get('t')
  const view = params.get('vue') === 'liste' || selected ? 'liste' : 'calendrier'

  const staff = useStaffIds()
  const mine = useMemo(() => libraryTechniques(techniques.rows, member?.user_id ?? '', staff), [techniques.rows, member, staff])
  const own = (t: { owner_id: string }) => isOwner(t, member?.user_id)
  const list = filterTechniques(mine, { q, category: category || undefined, position: position || undefined, gi: gi || undefined, uncertainOnly, mastery: mastery === '' ? undefined : Number(mastery) })
  const facets = techniqueFacets(mine)
  const current = mine.find((t) => t.id === selected) ?? null
  const linked = current ? cross.rows.filter((c) => c.technique_id === current.id) : []
  const related = current ? relatedTechniques(current.id, mine, chains.rows.filter((l) => l.owner_id === member?.user_id || (!!staff && staff.has(l.owner_id)))) : []
  const practice = current ? sessions.rows.filter((s) => s.owner_id === member?.user_id && s.technique_ids.includes(current.id)) : []
  const teaching = current ? lessons.rows.filter((l) => l.technique_ids.includes(current.id)) : []

  function select(id: string | null) {
    const next = new URLSearchParams(params)
    if (id) next.set('t', id)
    else next.delete('t')
    setParams(next)
    if (id && window.innerWidth < 1024) setTimeout(() => document.getElementById('fiche')?.scrollIntoView({ behavior: 'smooth' }), 50)
  }
  function setView(v: 'liste' | 'calendrier') {
    const next = new URLSearchParams(params)
    next.delete('t')
    if (v === 'liste') next.set('vue', 'liste')
    else next.delete('vue')
    setParams(next)
  }
  function toggleUncertain(on: boolean) {
    const next = new URLSearchParams(params)
    if (on) next.set('incertaines', '1')
    else next.delete('incertaines')
    setParams(next)
  }
  const { offer } = useGifts()
  async function run(fn: () => Promise<unknown>) {
    try { setError(null); await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  async function save(d: TechniqueDraft) {
    await run(async () => {
      const isNew = !editing || editing === 'new'
      const row = isNew ? await insertRow<Technique>('techniques', d) : await updateRow<Technique>('techniques', editing.id, d)
      await techniques.reload()
      if (isNew) void offer(giftEventKey('capsule', row.id))
      select(row.id)
      setEditing(null)
    })
  }

  return (
    <>
      <PageHeader title="Bibliothèque technique" subtitle={`${mine.length} fiches · ${mine.filter((t) => t.uncertain).length} à valider. Les notes originales sont conservées telles quelles.`} action={<button className="btn-primary" onClick={() => setEditing('new')}>Nouvelle technique</button>} />
      <ErrorText error={error} />
      {editing && (
        <Card className="mb-6">
          <CardTitle>{editing === 'new' ? 'Nouvelle technique' : `Modifier · ${editing.code ?? ''} ${editing.name}`}</CardTitle>
          <TechniqueForm initial={editing === 'new' ? undefined : editing} techniques={mine} onSubmit={save} onCancel={() => setEditing(null)} />
        </Card>
      )}
      <div className="mb-5 inline-flex rounded-xl border border-sand-dark bg-white p-1 text-sm" role="tablist" aria-label="Vue de la bibliothèque">
        <button role="tab" aria-selected={view === 'calendrier'} className={`rounded-md px-3 py-1.5 ${view === 'calendrier' ? 'bg-brand-green text-white' : 'text-stone-600 hover:text-ink'}`} onClick={() => setView('calendrier')}>Calendrier de saison</button>
        <button role="tab" aria-selected={view === 'liste'} className={`rounded-md px-3 py-1.5 ${view === 'liste' ? 'bg-brand-green text-white' : 'text-stone-600 hover:text-ink'}`} onClick={() => setView('liste')}>Liste & fiches</button>
      </div>
      {view === 'calendrier' ? (techniques.loading ? <Loading /> : <TechniqueCalendar techniques={mine} today={todayIso()} onOpen={(id) => navigate(`/capsule/${id}`)} experienceCounts={experiences.rows.reduce<Record<string, number>>((acc, e) => { if (e.owner_id === member?.user_id) acc[e.technique_id] = (acc[e.technique_id] ?? 0) + 1; return acc }, {})} />) : (<>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Rechercher (nom FR/EN/PT, ID, note)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Famille">
          <option value="">Toutes familles</option>
          {facets.categories.map((c) => <option key={c.value} value={c.value}>{c.value} ({c.count})</option>)}
        </select>
        <select className="input w-auto max-w-56" value={position} onChange={(e) => setPosition(e.target.value)} aria-label="Position">
          <option value="">Toutes positions</option>
          {facets.positions.map((c) => <option key={c.value} value={c.value}>{c.value} ({c.count})</option>)}
        </select>
        <select className="input w-auto" value={mastery} onChange={(e) => setMastery(e.target.value)} aria-label="Niveau de maîtrise">
          <option value="">Toute maîtrise</option>
          <option value="0">Non évalué</option>
          {MASTERY_LEVELS.map((l, i) => <option key={l} value={i + 1}>{i + 1}. {l}</option>)}
        </select>
        <select className="input w-auto" value={gi} onChange={(e) => setGi(e.target.value as GiMode | '')} aria-label="Gi">
          <option value="">Gi & No-Gi</option><option value="gi">Gi</option><option value="nogi">No-Gi</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={uncertainOnly} onChange={(e) => toggleUncertain(e.target.checked)} /> À valider uniquement</label>
      </div>
      {techniques.loading ? <Loading /> : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <p className="mb-2 text-xs text-stone-500">{list.length} / {mine.length} fiches</p>
            {list.length ? (
              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
                {list.map((t) => (
                  <li key={t.id}>
                    <button className={`w-full px-4 py-3 text-left hover:bg-stone-50 ${selected === t.id ? 'bg-accent/5' : ''}`} onClick={() => select(t.id)}>
                      <span className="block text-[11px] font-mono text-stone-400">{t.code}</span>
                      <span className="font-medium">{t.name}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {t.category && <Badge tone="accent">{t.category}</Badge>}
                        {t.technique_type && t.technique_type !== 'technique' && <Badge>{kindLabel(t.technique_type)}</Badge>}
                        {t.gi && <Badge>{giLabel(t.gi)}</Badge>}
                        {t.uncertain && <Badge tone="warn">À valider</Badge>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>{mine.length ? 'Aucun résultat.' : 'Bibliothèque vide — crée une fiche ou importe tes notes (Administration).'}</Empty>}
          </div>
          <div id="fiche" className="scroll-mt-4 lg:sticky lg:top-24 lg:self-start">
            {current ? (
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-stone-400">{current.code}</p>
                    <h2 className="font-display text-2xl">{current.name}</h2>
                    {(current.name_en || current.name_pt) && <p className="text-sm text-stone-500">{[current.name_en && `EN · ${current.name_en}`, current.name_pt && `PT · ${current.name_pt}`].filter(Boolean).join('   ')}</p>}
                    <p className="mt-1 flex flex-wrap gap-1">
                      {current.category && <Badge tone="accent">{current.category}</Badge>}
                      <Badge>{kindLabel(current.technique_type)}</Badge>
                      <Badge>{giLabel(current.gi)}</Badge>
                      <Badge tone={current.validation_status === 'valide' ? 'ok' : 'neutral'}>{current.validation_status === 'valide' ? 'Validée PO' : 'Validation PO en attente'}</Badge>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-primary" onClick={() => navigate(`/capsule/${current.id}`)}>Ouvrir la technique</button>
                    {own(current) && <button className="btn-secondary" onClick={() => setEditing(current)}>Modifier</button>}
                    {own(current) && <button className="btn-secondary text-red-700" onClick={() => { if (window.confirm(`Supprimer « ${current.name} » ?`)) void run(async () => { await deleteRow('techniques', current.id); select(null); await techniques.reload() }) }}>Supprimer</button>}
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                  <Meta k="Départ" v={current.position_start} />
                  <Meta k="Arrivée" v={current.position_end} />
                  {own(current) && <Meta k="Maîtrise" v={masteryLabel(current.mastery)} />}
                  <Meta k="Appris le" v={current.learned_on ? formatDateFr(current.learned_on) : null} />
                  <Meta k="Enseignant" v={current.teacher} />
                  <Meta k="Contexte" v={current.source_context} />
                </dl>
                {current.uncertain && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-medium">Terme ou interprétation à valider par le PO</p>
                    <p>{current.uncertainty_note ?? 'Interprétation technique incertaine.'}</p>
                  </div>
                )}
                {current.validation_status !== 'valide' && (
                  <button className="mt-3 text-sm text-accent underline" onClick={() => void run(async () => { await updateRow('techniques', current.id, { uncertain: false, validation_status: 'valide' }); await techniques.reload() })}>Valider cette fiche</button>
                )}
                {current.description && <Section title="Description" text={current.description} />}
                {current.steps && <Section title="Étapes techniques" text={current.steps} />}
                {current.key_points && <Section title="Points de vigilance" text={current.key_points} />}
                {current.variants && <Section title="Variantes" text={current.variants} />}
                {current.opponent_reactions && <Section title="Réactions de l'adversaire" text={current.opponent_reactions} />}
                {current.video_url && <p className="mt-4 text-sm"><a className="text-accent underline" href={current.video_url} target="_blank" rel="noreferrer">Voir la vidéo</a></p>}
                <div className="mt-4">
                  <CardTitle>Techniques associées</CardTitle>
                  {related.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {related.map((r) => <li key={r.technique.id}><button className="rounded-full border border-stone-200 px-3 py-1 text-xs hover:border-accent hover:text-accent" onClick={() => select(r.technique.id)}><span className="text-stone-400">{r.relation} · </span>{r.technique.name}</button></li>)}
                    </ul>
                  ) : <p className="text-sm text-stone-500">Aucune.</p>}
                </div>
                {current.original_note && (
                  <div className="mt-4">
                    <CardTitle>Notes originales (conservées)</CardTitle>
                    <pre className="whitespace-pre-wrap rounded-lg bg-stone-50 p-3 font-mono text-xs text-stone-700">{current.original_note}</pre>
                  </div>
                )}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <CardTitle>Historique de pratique</CardTitle>
                    {practice.length ? <ul className="text-sm">{practice.map((s) => <li key={s.id}>{formatDateFr(s.session_date)}</li>)}</ul> : <p className="text-sm text-stone-500">Aucune séance liée.</p>}
                  </div>
                  <div>
                    <CardTitle>Historique d'enseignement</CardTitle>
                    {teaching.length ? <ul className="text-sm">{teaching.map((l) => <li key={l.id}>{formatDateFr(l.planned_date)} · {l.title}</li>)}</ul> : <p className="text-sm text-stone-500">Jamais enseignée.</p>}
                  </div>
                </div>
                <div className="mt-4">
                  <CardTitle>Cross-references externes</CardTitle>
                  {linked.length ? (
                    <ul className="text-sm">{linked.map((c) => <li key={c.id}>{refs.rows.find((r) => r.id === c.reference_id)?.name ?? '—'} <Badge>{c.relation}</Badge></li>)}</ul>
                  ) : <p className="text-sm text-stone-500">Aucune — à relier dans Correspondances.</p>}
                </div>
                {current.tags.length > 0 && <p className="mt-4 flex flex-wrap gap-1">{current.tags.map((t) => <Badge key={t}>#{t}</Badge>)}</p>}
              </Card>
            ) : <Empty>Sélectionne une fiche pour la consulter.</Empty>}
          </div>
        </div>
      )}
      </>)}
    </>
  )
}

function Meta({ k, v }: { k: string; v: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-stone-400">{k}</dt>
      <dd className="text-stone-800">{v || '—'}</dd>
    </div>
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
