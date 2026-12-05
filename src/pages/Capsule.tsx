import { useStaffIds } from '../hooks/useStaffIds'
import { libraryTechniques, sharedResourcesFor } from '../lib/sharing'
import TeacherResources from '../components/TeacherResources'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { useGifts } from '../components/GiftProvider'
import { giftEventKey } from '../lib/gifts'
import { deleteRow, deleteWhere, insertRow, removeFile, signedFileUrl, updateRow, uploadFile } from '../lib/api'
import { buildSeasonCalendar, familyColor } from '../lib/seasonCalendar'
import { planExperienceSession } from '../lib/experiences'
import { attachableResources, classifyUrl, resourcesOf, storagePath } from '../lib/resourceLibrary'
import { youtubeSearchUrl } from '../lib/resources'
import { formatDateFr, todayIso } from '../lib/dates'
import { giLabel, kindLabel } from '../lib/labels'
import type { Experience, Resource, ResourceLink, Technique, TrainingSession } from '../types'
import ExperienceRating, { type ExperiencePatch, type NewExperience } from '../components/ExperienceRating'
import CapsuleResources from '../components/CapsuleResources'
import CapsuleProgress from '../components/CapsuleProgress'
import { Loading } from '../components/ui'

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
  if (!t || !member) return <p className="p-6 text-stone-600">Capsule introuvable. <Link className="underline" to="/bibliotheque">Retour à la bibliothèque</Link></p>

  const color = familyColor(t.category)
  const myExp = experiences.rows.filter((e) => e.technique_id === t.id && e.owner_id === member.user_id)
  const myRes = resources.rows.filter((r) => r.owner_id === member.user_id)
  const myLinks = links.rows.filter((l) => l.owner_id === member.user_id)
  const linked = resourcesOf(t.id, myRes, myLinks)
  const teacherRes = sharedResourcesFor(t.id, resources.rows, links.rows, member.user_id, staff)
  const prev = ordered[idx - 1]?.technique
  const next = ordered[idx + 1]?.technique

  async function createExperience(d: NewExperience): Promise<string> {
    const plan = planExperienceSession({ techniqueId: t!.id, date: d.experienced_on, context: d.context }, sessions.rows.filter((s) => s.owner_id === member!.user_id))
    let sessionId = plan.sessionId
    if (plan.create) sessionId = (await insertRow<TrainingSession>('sessions', plan.create)).id
    else if (sessionId && plan.techniqueIds) await updateRow('sessions', sessionId, { technique_ids: plan.techniqueIds })
    const e = await insertRow<Experience>('experiences', { technique_id: t!.id, session_id: sessionId, experienced_on: d.experienced_on, context: d.context, feeling: d.feeling, rating: d.rating, comment: d.comment })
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
    <article className="-mx-4 -mt-6 sm:mx-0 sm:mt-0" onTouchStart={(e) => { const p = e.touches[0]; if (p) touch.current = { x: p.clientX, y: p.clientY } }} onTouchEnd={onTouchEnd}>
      <header className="relative overflow-hidden bg-brand-green px-4 pb-6 pt-5 text-white sm:rounded-3xl sm:px-6">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative flex items-center justify-between text-sm text-white/80">
          <Link to="/bibliotheque" className="hover:text-white">← Calendrier</Link>
          <span className="tabular-nums">{box!.number} / {ordered.length}</span>
        </div>
        <div className="relative mt-4 flex items-start gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-yellow font-display text-3xl text-ink">{box!.number}</span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight sm:text-3xl">{t.name}</h1>
            {(t.name_en || t.name_pt) && <p className="text-sm text-white/75">{[t.name_en, t.name_pt].filter(Boolean).join(' · ')}</p>}
            <p className="mt-1 text-xs text-white/60">{t.learned_on ? `Appris le ${formatDateFr(t.learned_on)}` : 'Date non renseignée'}{t.teacher ? ` · ${t.teacher}` : ''}</p>
          </div>
        </div>
        <p className="relative mt-4 flex flex-wrap gap-1.5 text-xs">
          {t.category && <span className="rounded-full px-2.5 py-1 font-medium" style={{ backgroundColor: color }}>{t.category}</span>}
          <span className="rounded-full bg-white/15 px-2.5 py-1">{kindLabel(t.technique_type)}</span>
          {t.gi && <span className="rounded-full bg-white/15 px-2.5 py-1">{giLabel(t.gi)}</span>}
        </p>
      </header>

      <nav role="tablist" aria-label="Espaces de la capsule" className="sticky top-0 z-10 mx-2 -mt-4 grid grid-cols-4 gap-1 rounded-2xl bg-white p-1 shadow-md ring-1 ring-sand-dark sm:mx-0 sm:mt-4">
        {TABS.map(({ name, icon }) => {
          const count = name === 'Ressources' ? linked.length : name === 'Expériences' || name === 'Progression' ? myExp.length : 0
          return (
            <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
              className={`relative flex min-h-14 flex-col items-center justify-center rounded-xl text-[11px] font-medium transition sm:text-xs ${tab === name ? 'bg-brand-green text-white' : 'text-stone-500 active:bg-sand'}`}>
              <span aria-hidden="true" className="text-lg leading-none">{icon}</span>{name}
              {count > 0 && name !== 'Expériences' && <span className={`absolute right-1.5 top-1 rounded-full px-1.5 text-[10px] ${tab === name ? 'bg-brand-yellow text-ink' : 'bg-sand text-stone-600'}`}>{count}</span>}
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
        {tab === 'Progression' && <CapsuleProgress experiences={myExp} />}
      </section>

      <footer className="grid grid-cols-2 gap-3 px-4 pb-4 sm:px-0">
        {prev ? <Link to={`/capsule/${prev.id}`} aria-label={`Capsule précédente : ${prev.name}`} className="rounded-2xl bg-white p-3 text-sm ring-1 ring-sand-dark active:scale-[0.98]"><span className="block text-xs text-stone-400">← Précédente</span><span className="line-clamp-1 font-medium">{prev.name}</span></Link> : <span />}
        {next ? <Link to={`/capsule/${next.id}`} aria-label={`Capsule suivante : ${next.name}`} className="rounded-2xl bg-white p-3 text-right text-sm ring-1 ring-sand-dark active:scale-[0.98]"><span className="block text-xs text-stone-400">Suivante →</span><span className="line-clamp-1 font-medium">{next.name}</span></Link> : <span />}
        <p className="col-span-2 text-center text-[11px] text-stone-400 sm:hidden">Glisse vers la gauche ou la droite pour changer de capsule</p>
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
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">Étapes</h2>
          <ol aria-label="Étapes" className="space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-sand-dark">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-green text-sm font-semibold text-white">{i + 1}</span>
                <span className="pt-0.5 text-[15px]">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {vigilance.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-blue">Points de vigilance</h2>
          <ul className="flex flex-wrap gap-2">{vigilance.map((v, i) => <li key={i} className="rounded-full bg-brand-blue/10 px-3 py-1.5 text-sm text-brand-blue">⚠ {v}</li>)}</ul>
        </section>
      )}
      {t.variants && <Fold title="Variantes" text={t.variants} />}
      {t.opponent_reactions && <Fold title="Réactions de l'adversaire" text={t.opponent_reactions} />}
      {!hasContent && <p className="rounded-2xl bg-white p-4 text-sm text-stone-500 ring-1 ring-sand-dark">Pas encore d'explication rédigée : tes notes originales sont juste en dessous.</p>}
      <details className="group rounded-2xl bg-white ring-1 ring-sand-dark" open={!hasContent}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">📝 Mes notes originales <span className="text-stone-400 transition group-open:rotate-180">⌄</span></summary>
        <pre className="whitespace-pre-wrap px-4 pb-4 font-mono text-xs text-stone-700">{t.original_note}</pre>
      </details>
      <button type="button" onClick={onRate} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow font-semibold text-ink shadow-sm active:scale-[0.99]">⭐ Noter ma dernière pratique</button>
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
