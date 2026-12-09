import OppositionStats from '../components/OppositionStats'
import { useStaffIds } from '../hooks/useStaffIds'
import { libraryTechniques, sharedResourcesFor } from '../lib/sharing'
import TeacherResources from '../components/TeacherResources'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { useGifts } from '../components/GiftProvider'
import { giftEventKey } from '../lib/gifts'
import { assessTechnique, saveAssessment, deleteRow, deleteWhere, insertRow, removeFile, signedFileUrl, updateRow, uploadFile } from '../lib/api'
import { buildSeasonCalendar, familyColor } from '../lib/seasonCalendar'
import { planExperienceSession } from '../lib/experiences'
import { attachableResources, classifyUrl, resourcesOf, storagePath } from '../lib/resourceLibrary'
import { youtubeId, youtubeSearchUrl } from '../lib/resources'
import { formatDateFr, todayIso } from '../lib/dates'
import { giLabel, kindLabel } from '../lib/labels'
import type { Experience, Resource, ResourceLink, Technique, TechniqueAssessment, TrainingSession } from '../types'
import AssessmentList, { type Assessment } from '../components/AssessmentList'
import ExperienceRating, { type ExperiencePatch, type NewExperience } from '../components/ExperienceRating'
import CapsuleResources from '../components/CapsuleResources'
import CapsuleProgress from '../components/CapsuleProgress'
import { Loading } from '../components/ui'
import Visual from '../components/Visual'
import { familyVisual, visualUrl } from '../lib/visuals'

const TABS = [
  { name: 'Technique', icon: '🥋' },
  { name: 'Ressources', icon: '🎬' },
  { name: 'Expériences', icon: '⭐' },
  { name: 'Progression', icon: '📈' },
] as const
type Tab = (typeof TABS)[number]['name']

export default function Capsule() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions')
  const assessments = useRows<TechniqueAssessment>('assessments')
  const experiences = useRows<Experience>('experiences')
  const resources = useRows<Resource>('resources')
  const links = useRows<ResourceLink>('resourceLinks')
  const [params] = useSearchParams()
  const initialTab: Tab = params.get('onglet') === 'experiences' ? 'Expériences' : params.get('onglet') === 'ressources' ? 'Ressources' : 'Technique'
  const [tabState, setTabState] = useState<{ id: string | undefined; tab: Tab }>({ id, tab: initialTab })
  const tab = tabState.id === id ? tabState.tab : initialTab
  const setTab = (t: Tab) => setTabState({ id, tab: t })
  const touch = useRef<{ x: number; y: number } | null>(null)
  const { offer } = useGifts()

  const staff = useStaffIds()
  const mine = useMemo(() => libraryTechniques(techniques.rows, member?.user_id ?? '', staff), [techniques.rows, member, staff])
  const ordered = useMemo(() => buildSeasonCalendar(mine, today).ordered, [mine, today])
  const idx = ordered.findIndex((b) => b.technique.id === id)
  const box = idx >= 0 ? ordered[idx] : null
  const t = box?.technique ?? null
  const getFileUrl = useCallback((p: string) => signedFileUrl(p), [])

  if (techniques.loading || staff === null) return <Loading />
  if (!t || !member) return <p className="p-6 text-stone-600">Technique introuvable. <Link className="underline" to="/bibliotheque">Retour à la bibliothèque</Link></p>

  const color = familyColor(t.category)
  const myExp = experiences.rows.filter((e) => e.technique_id === t.id && e.owner_id === member.user_id)
  const myRes = resources.rows.filter((r) => r.owner_id === member.user_id)
  const myLinks = links.rows.filter((l) => l.owner_id === member.user_id)
  const linked = resourcesOf(t.id, myRes, myLinks)
  const teacherRes = sharedResourcesFor(t.id, resources.rows, links.rows, member.user_id, staff)
  const heroVideo = [...linked, ...teacherRes].map((r) => (r.url ? youtubeId(r.url) : null)).find(Boolean) ?? null
  const prev = ordered[idx - 1]?.technique
  const next = ordered[idx + 1]?.technique

  async function createExperience(d: NewExperience): Promise<string> {
    const plan = planExperienceSession({ techniqueId: t!.id, date: d.experienced_on, context: d.context }, sessions.rows.filter((s) => s.owner_id === member!.user_id))
    let sessionId = plan.sessionId
    if (plan.create) sessionId = (await insertRow<TrainingSession>('sessions', plan.create)).id
    else if (sessionId && plan.techniqueIds) await updateRow('sessions', sessionId, { technique_ids: plan.techniqueIds })
    const e = await insertRow<Experience>('experiences', { technique_id: t!.id, session_id: sessionId, experienced_on: d.experienced_on, context: d.context, feeling: d.feeling, efficacy: d.efficacy, comment: d.comment })
    await Promise.all([experiences.reload(), sessions.reload()])
    void offer(giftEventKey('experience', e.id))
    return e.id
  }
  async function updateExperience(expId: string, patch: ExperiencePatch) {
    const current = experiences.rows.find((e) => e.id === expId)
    const row: Record<string, unknown> = { ...patch }
    if (patch.experienced_on && current && current.experienced_on !== patch.experienced_on) {
      const plan = planExperienceSession({ techniqueId: t!.id, date: patch.experienced_on, context: patch.context ?? current.context }, sessions.rows.filter((s) => s.owner_id === member!.user_id))
      let session_id = plan.sessionId
      if (plan.create) session_id = (await insertRow<TrainingSession>('sessions', plan.create)).id
      else if (session_id && plan.techniqueIds) await updateRow('sessions', session_id, { technique_ids: plan.techniqueIds })
      row.session_id = session_id
    }
    await updateRow('experiences', expId, row)
    await Promise.all([experiences.reload(), sessions.reload()])
  }
  async function link(resourceId: string) {
    await insertRow('resourceLinks', { resource_id: resourceId, technique_id: t!.id })
  }
  async function createAndLink(row: Partial<Resource>) {
    const r = await insertRow<Resource>('resources', row)
    await link(r.id)
    await Promise.all([resources.reload(), links.reload()])
    void offer(giftEventKey('resource', r.id))
  }
  function onTouchEnd(e: React.TouchEvent) {
    const start = touch.current
    touch.current = null
    const end = e.changedTouches[0]
    if (!start || !end) return
    const dx = end.clientX - start.x
    if (Math.abs(dx) < 80 || Math.abs(end.clientY - start.y) > 60) return
    if (dx > 0 && prev) navigate(`/capsule/${prev.id}`)
    if (dx < 0 && next) navigate(`/capsule/${next.id}`)
  }

  return (
    <article className="-mx-4 -mt-4 sm:mx-0 sm:mt-0 lg:mx-auto lg:max-w-5xl" onTouchStart={(e) => { const p = e.touches[0]; if (p) touch.current = { x: p.clientX, y: p.clientY } }} onTouchEnd={onTouchEnd}>
      <header className="relative">
        <Visual src={heroVideo ? `https://i.ytimg.com/vi/${heroVideo}/hqdefault.jpg` : familyVisual(t.category) ?? visualUrl('capsule-cover')} alt={heroVideo ? `Vidéo : ${t.name}` : ''} emblem={String(box!.number)} className="h-60 sm:h-72 sm:rounded-3xl">
          <div className="flex h-full flex-col justify-between p-4">
            <div className="flex items-center justify-between text-sm text-ash">
              <Link to="/bibliotheque" className="rounded-full bg-carbon/60 px-3 py-1 hover:text-bone">← Techniques</Link>
              <span className="rounded-full bg-carbon/60 px-3 py-1 tabular-nums">{box!.number} / {ordered.length}</span>
            </div>
            {heroVideo && (
              <button type="button" onClick={() => setTab('Ressources')} aria-label={`Voir la vidéo de ${t.name}`} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-carbon/70 ring-2 ring-bone/80 transition active:scale-95">
                <span className="ml-1 border-y-[11px] border-l-[18px] border-y-transparent border-l-bone" aria-hidden="true" />
              </button>
            )}
            <span />
          </div>
        </Visual>
        <div className="px-4 pt-3 sm:px-0">
          <h1 className="font-display text-4xl leading-none text-bone">{t.name}</h1>
          {(t.name_en || t.name_pt) && <p className="mt-1 text-sm text-ash">{[t.name_en, t.name_pt].filter(Boolean).join(' · ')}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-ash">
            {t.category && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />{t.category}</span>}
            <span aria-hidden="true">•</span><span>{kindLabel(t.technique_type)}</span>
            {t.gi && <><span aria-hidden="true">•</span><span>{giLabel(t.gi)}</span></>}
          </p>
          <p className="mt-1 text-xs text-stone-400">{t.learned_on ? `Appris le ${formatDateFr(t.learned_on)}` : 'Date non renseignée'}{t.teacher ? ` · ${t.teacher}` : ''}</p>
        </div>
      </header>

      <section aria-label="Mon autoévaluation" className="mt-4 px-4 sm:px-0">
        {!assessments.loading && !assessments.error && (() => {
          const mine = assessments.rows.find((a) => a.technique_id === t.id)
          return (
            <AssessmentList key={t.id} compact techniques={[t]}
              assessments={mine ? { [t.id]: { ease: mine.ease ?? null, efficacy: mine.efficacy, experience: mine.experience ?? null, difficulty: mine.difficulty, preference: mine.preference } satisfies Assessment } : {}}
              save={async (id, patch) => { const [[field, value]] = Object.entries(patch) as [keyof Assessment, number][]; await assessTechnique(id, field, value) }}
              saveAll={async (id, values) => { const stored = await saveAssessment(id, values); void assessments.reload(); return stored }} />
          )
        })()}
      </section>

      <nav role="tablist" aria-label="Espaces de la technique" className="sticky top-14 z-10 -mx-0 mt-4 flex gap-2 overflow-x-auto bg-carbon/90 px-4 py-2 backdrop-blur sm:px-0 lg:top-16">
        {TABS.map(({ name, icon }) => {
          const count = name === 'Ressources' ? linked.length + teacherRes.length : name === 'Expériences' || name === 'Progression' ? myExp.length : 0
          return (
            <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
              className={`relative flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition ${tab === name ? 'gold' : 'border border-line bg-panel text-bone active:bg-coal'}`}>
              <span aria-hidden="true">{icon}</span>{name}
              {count > 0 && name !== 'Expériences' && <span className={`rounded-full px-1.5 text-[10px] ${tab === name ? 'bg-carbon/20' : 'bg-coal text-ash'}`}>{count}</span>}
            </button>
          )
        })}
      </nav>

      <section role="tabpanel" aria-label={tab} className="px-4 py-5 sm:px-0">
        {tab === 'Technique' && <TechniqueSpace t={t} onRate={() => setTab('Expériences')} />}
        {tab === 'Ressources' && teacherRes.length > 0 && <TeacherResources items={teacherRes} getFileUrl={getFileUrl} />}
        {tab === 'Ressources' && (
          <CapsuleResources
            techniqueName={t.name}
            searchUrl={youtubeSearchUrl(t)}
            linked={linked}
            attachable={attachableResources(t.id, myRes, myLinks)}
            getFileUrl={getFileUrl}
            onAddLink={(url) => createAndLink({ kind: classifyUrl(url) ?? 'link', url, title: '' })}
            onAddNote={(text) => createAndLink({ kind: 'note', note_text: text, title: '' })}
            onUploadFile={async (file, kind) => {
              if (kind === 'note') return createAndLink({ kind: 'note', note_text: (await file.text()).slice(0, 20000), title: file.name })
              const path = storagePath(member.user_id, file.name, crypto.randomUUID())
              await uploadFile(path, file)
              try {
                await createAndLink({ kind, storage_path: path, mime_type: file.type, size_bytes: file.size, title: file.name })
              } catch (e) {
                await removeFile(path).catch(() => {})
                throw e
              }
            }}
            onAttach={async (rid) => { await link(rid); await links.reload() }}
            onUnlink={async (rid) => { await deleteWhere('resourceLinks', { resource_id: rid, technique_id: t.id }); await links.reload() }}
            onDelete={async (r) => {
              await deleteRow('resources', r.id)
              if (r.storage_path) await removeFile(r.storage_path).catch(() => {})
              await Promise.all([resources.reload(), links.reload()])
            }}
            onRate={async (rid, rating, comment) => {
              const firstRating = resources.rows.find((x) => x.id === rid)?.rating == null
              await updateRow('resources', rid, { rating, rating_comment: comment, rated_at: new Date().toISOString() })
              await resources.reload()
              if (firstRating) void offer(giftEventKey('video_rating', rid))
            }}
          />
        )}
        {tab === 'Expériences' && (
          <div className="space-y-4">
            <ExperienceRating key={t.id} techniqueName={t.name} today={today} onCreate={createExperience} onUpdate={updateExperience} />
            {myExp.length > 0 && <button type="button" className="w-full text-center text-sm text-brand-green underline" onClick={() => setTab('Progression')}>Voir mes {myExp.length} expérience{myExp.length > 1 ? 's' : ''} →</button>}
          </div>
        )}
        {tab === 'Progression' && <OppositionStats techniqueId={t.id} />}
        {tab === 'Progression' && <CapsuleProgress experiences={myExp} />}
      </section>

      <footer className="grid grid-cols-2 gap-3 px-4 pb-4 sm:px-0">
        {prev ? <Link to={`/capsule/${prev.id}`} aria-label={`Technique précédente : ${prev.name}`} className="rounded-2xl bg-white p-3 text-sm ring-1 ring-sand-dark active:scale-[0.98]"><span className="block text-xs text-stone-400">← Précédente</span><span className="line-clamp-1 font-medium">{prev.name}</span></Link> : <span />}
        {next ? <Link to={`/capsule/${next.id}`} aria-label={`Technique suivante : ${next.name}`} className="rounded-2xl bg-white p-3 text-right text-sm ring-1 ring-sand-dark active:scale-[0.98]"><span className="block text-xs text-stone-400">Suivante →</span><span className="line-clamp-1 font-medium">{next.name}</span></Link> : <span />}
        <p className="col-span-2 text-center text-[11px] text-stone-400 sm:hidden">Glisse vers la gauche ou la droite pour changer de technique</p>
      </footer>
    </article>
  )
}

function splitSteps(text: string): string[] {
  return text.split('\n').map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean)
}

function TechniqueSpace({ t, onRate }: { t: Technique; onRate: () => void }) {
  const steps = t.steps ? splitSteps(t.steps) : []
  const vigilance = t.key_points ? splitSteps(t.key_points) : []
  const hasContent = t.description || steps.length || vigilance.length || t.variants || t.opponent_reactions
  return (
    <div className="space-y-4">
      {t.uncertain && <p className="rounded-2xl bg-brand-yellow/20 p-3 text-sm ring-1 ring-brand-yellow/50">🤔 À valider : {t.uncertainty_note}</p>}
      {(t.position_start || t.position_end) && (
        <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm ring-1 ring-sand-dark">
          <span className="rounded-full bg-sand px-3 py-1">{t.position_start ?? '—'}</span>
          {t.position_end && <><span aria-hidden="true">→</span><span className="rounded-full bg-brand-green/10 px-3 py-1 text-brand-green">{t.position_end}</span></>}
        </div>
      )}
      {t.description && <p className="rounded-2xl bg-white p-4 text-[15px] leading-relaxed ring-1 ring-sand-dark">{t.description}</p>}
      {steps.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-3 font-display text-xl text-bone">Étapes clés</h2>
          <ol aria-label="Étapes" className="space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl border border-line bg-coal p-3">
                <span className="gold flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">{i + 1}</span>
                <span className="pt-0.5 text-[15px]">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {vigilance.length > 0 && (
        <section>
          <h2 className="mb-2 font-display text-xl text-bone">Points de vigilance</h2>
          <ul className="flex flex-wrap gap-2">{vigilance.map((v, i) => <li key={i} className="rounded-full border border-blood/50 bg-blood/15 px-3 py-1.5 text-sm text-red-700">⚠ {v}</li>)}</ul>
        </section>
      )}
      {t.variants && <Fold title="Variantes" text={t.variants} />}
      {t.opponent_reactions && <Fold title="Réactions de l'adversaire" text={t.opponent_reactions} />}
      {!hasContent && <p className="rounded-2xl bg-white p-4 text-sm text-stone-500 ring-1 ring-sand-dark">Pas encore d'explication rédigée : tes notes originales sont juste en dessous.</p>}
      <details className="group rounded-2xl bg-white ring-1 ring-sand-dark" open={!hasContent}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">📝 Mes notes originales <span className="text-stone-400 transition group-open:rotate-180">⌄</span></summary>
        <pre className="whitespace-pre-wrap px-4 pb-4 font-mono text-xs text-stone-700">{t.original_note}</pre>
      </details>
      <button type="button" onClick={onRate} className="gold flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-display text-lg active:scale-[0.99]">⭐ Noter ma dernière pratique</button>
    </div>
  )
}

function Fold({ title, text }: { title: string; text: string }) {
  return (
    <details className="group rounded-2xl bg-white ring-1 ring-sand-dark">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">{title} <span className="text-stone-400 transition group-open:rotate-180">⌄</span></summary>
      <p className="whitespace-pre-wrap px-4 pb-4 text-sm text-stone-800">{text}</p>
    </details>
  )
}
