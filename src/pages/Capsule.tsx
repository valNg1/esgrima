import { useCallback, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, deleteWhere, insertRow, removeFile, signedFileUrl, updateRow, uploadFile } from '../lib/api'
import { buildSeasonCalendar, familyColor } from '../lib/seasonCalendar'
import { planExperienceSession } from '../lib/experiences'
import { attachableResources, resourcesOf, storagePath } from '../lib/resourceLibrary'
import { classifyUrl } from '../lib/resourceLibrary'
import { youtubeSearchUrl } from '../lib/resources'
import { formatDateFr, todayIso } from '../lib/dates'
import { giLabel, kindLabel } from '../lib/labels'
import type { Experience, Resource, ResourceLink, Technique, TrainingSession } from '../types'
import ExperienceQuickForm from '../components/ExperienceQuickForm'
import CapsuleResources from '../components/CapsuleResources'
import CapsuleProgress from '../components/CapsuleProgress'
import { Badge, Loading } from '../components/ui'

const TABS = ['Technique', 'Ressources', 'Expériences', 'Progression'] as const
type Tab = (typeof TABS)[number]

export default function Capsule() {
  const { id } = useParams()
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions')
  const experiences = useRows<Experience>('experiences')
  const resources = useRows<Resource>('resources')
  const links = useRows<ResourceLink>('resourceLinks')
  const [tab, setTab] = useState<Tab>('Technique')

  const mine = useMemo(() => techniques.rows.filter((t) => t.owner_id === member?.user_id), [techniques.rows, member])
  const ordered = useMemo(() => buildSeasonCalendar(mine, today).ordered, [mine, today])
  const idx = ordered.findIndex((b) => b.technique.id === id)
  const box = idx >= 0 ? ordered[idx] : null
  const t = box?.technique ?? null
  const getFileUrl = useCallback((p: string) => signedFileUrl(p), [])

  if (techniques.loading) return <Loading />
  if (!t || !member) return <p className="p-6 text-stone-600">Capsule introuvable. <Link className="underline" to="/bibliotheque">Retour à la bibliothèque</Link></p>

  const color = familyColor(t.category)
  const myExp = experiences.rows.filter((e) => e.technique_id === t.id && e.owner_id === member.user_id)
  const myRes = resources.rows.filter((r) => r.owner_id === member.user_id)
  const myLinks = links.rows.filter((l) => l.owner_id === member.user_id)
  const prev = ordered[idx - 1]?.technique
  const next = ordered[idx + 1]?.technique

  async function saveExperience(d: { context: Experience['context']; feeling: Experience['feeling']; experienced_on: string; comment: string }) {
    const plan = planExperienceSession({ techniqueId: t!.id, date: d.experienced_on, context: d.context }, sessions.rows.filter((s) => s.owner_id === member!.user_id))
    let sessionId = plan.sessionId
    if (plan.create) sessionId = (await insertRow<TrainingSession>('sessions', plan.create)).id
    else if (sessionId && plan.techniqueIds) await updateRow('sessions', sessionId, { technique_ids: plan.techniqueIds })
    await insertRow('experiences', { technique_id: t!.id, session_id: sessionId, experienced_on: d.experienced_on, context: d.context, feeling: d.feeling, comment: d.comment || null })
    await Promise.all([experiences.reload(), sessions.reload()])
  }
  async function link(resourceId: string) {
    await insertRow('resourceLinks', { resource_id: resourceId, technique_id: t!.id })
  }
  async function createAndLink(row: Partial<Resource>) {
    const r = await insertRow<Resource>('resources', row)
    await link(r.id)
    await Promise.all([resources.reload(), links.reload()])
  }

  return (
    <article className="-mx-4 -mt-6 sm:mx-0 sm:mt-0">
      <header className="relative overflow-hidden bg-brand-green px-4 pb-5 pt-6 text-white sm:rounded-2xl sm:px-6">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <Link to="/bibliotheque" className="relative text-sm text-white/80 hover:text-white">← Calendrier</Link>
        <div className="relative mt-3 flex items-start gap-4">
          <span className="font-display text-5xl leading-none text-brand-yellow">{box!.number}</span>
          <div className="min-w-0">
            <p className="font-mono text-xs text-white/70">{t.code}{t.learned_on ? ` · ${formatDateFr(t.learned_on)}` : ''}{t.teacher ? ` · ${t.teacher}` : ''}</p>
            <h1 className="font-display text-2xl leading-tight sm:text-3xl">{t.name}</h1>
            {(t.name_en || t.name_pt) && <p className="text-sm text-white/75">{[t.name_en, t.name_pt].filter(Boolean).join(' · ')}</p>}
          </div>
        </div>
        <p className="relative mt-3 flex flex-wrap gap-1.5 text-xs">
          {t.category && <span className="rounded-full px-2 py-0.5" style={{ backgroundColor: color }}>{t.category}</span>}
          <span className="rounded-full bg-white/15 px-2 py-0.5">{kindLabel(t.technique_type)}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5">{giLabel(t.gi)}</span>
          {myExp.length > 0 && <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-ink">{myExp.length} expérience{myExp.length > 1 ? 's' : ''}</span>}
        </p>
      </header>

      <nav role="tablist" aria-label="Espaces de la capsule" className="sticky top-0 z-10 grid grid-cols-4 border-b border-sand-dark bg-sand/95 backdrop-blur sm:mt-4 sm:rounded-xl sm:border">
        {TABS.map((name) => (
          <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
            className={`min-h-12 px-1 text-[13px] font-medium sm:text-sm ${tab === name ? 'border-b-2 border-brand-green text-brand-green' : 'text-stone-500'}`}>{name}</button>
        ))}
      </nav>

      <section role="tabpanel" aria-label={tab} className="px-4 py-5 sm:px-0">
        {tab === 'Technique' && <TechniqueSpace t={t} />}
        {tab === 'Ressources' && (
          <CapsuleResources
            techniqueName={t.name}
            searchUrl={youtubeSearchUrl(t)}
            linked={resourcesOf(t.id, myRes, myLinks)}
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
          />
        )}
        {tab === 'Expériences' && (
          <div className="space-y-6">
            <ExperienceQuickForm today={today} onSave={saveExperience} />
            {myExp.length > 0 && <button type="button" className="text-sm text-brand-green underline" onClick={() => setTab('Progression')}>Voir mes {myExp.length} expérience{myExp.length > 1 ? 's' : ''} →</button>}
          </div>
        )}
        {tab === 'Progression' && <CapsuleProgress experiences={myExp} />}
      </section>

      <footer className="flex items-center justify-between gap-2 border-t border-sand-dark px-4 py-4 text-sm sm:px-0">
        {prev ? <Link to={`/capsule/${prev.id}`} className="max-w-[45%] truncate text-stone-600 hover:text-ink" aria-label={`Capsule précédente : ${prev.name}`}>← {prev.name}</Link> : <span />}
        {next ? <Link to={`/capsule/${next.id}`} className="max-w-[45%] truncate text-right text-stone-600 hover:text-ink" aria-label={`Capsule suivante : ${next.name}`}>{next.name} →</Link> : <span />}
      </footer>
    </article>
  )
}

function TechniqueSpace({ t }: { t: Technique }) {
  const blocks: [string, string | null][] = [['Explication', t.description], ['Étapes', t.steps], ['Points de vigilance', t.key_points], ['Variantes', t.variants], ["Réactions de l'adversaire", t.opponent_reactions]]
  const filled = blocks.filter(([, v]) => v)
  return (
    <div className="space-y-5">
      {t.uncertain && <p className="rounded-xl border border-brand-yellow/60 bg-brand-yellow/15 p-3 text-sm">À valider : {t.uncertainty_note}</p>}
      {(t.position_start || t.position_end) && <p className="text-sm text-stone-700"><span className="font-medium">Position · </span>{t.position_start ?? '—'}{t.position_end ? ` → ${t.position_end}` : ''}</p>}
      {filled.length === 0 && <p className="text-sm text-stone-500">Pas encore d'explication rédigée : tes notes originales sont ci-dessous.</p>}
      {filled.map(([title, text]) => (
        <section key={title}>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">{title}</h2>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-stone-800">{text}</p>
        </section>
      ))}
      {t.original_note && (
        <section>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">Notes originales</h2>
          <pre className="whitespace-pre-wrap rounded-xl bg-white p-3 font-mono text-xs text-stone-700 ring-1 ring-sand-dark">{t.original_note}</pre>
        </section>
      )}
      <p className="flex flex-wrap gap-1"><Badge>Notes conservées telles quelles</Badge></p>
    </div>
  )
}
