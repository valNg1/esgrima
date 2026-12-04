import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Technique, TechniqueResource } from '../types'
import { buildSeasonCalendar, familyColor, type CalendarBox, type CalendarMonth } from '../lib/seasonCalendar'
import { isHttpUrl, techniqueResources, youtubeSearchUrl } from '../lib/resources'
import { giLabel, kindLabel } from '../lib/labels'
import { formatDateFr } from '../lib/dates'
import { masteryLabel } from '../lib/library'
import { Badge } from './ui'

interface Props {
  techniques: Technique[]
  today: string
  onAddResource: (techniqueId: string, r: TechniqueResource) => Promise<void>
  onOpenSheet: (techniqueId: string) => void
}

export default function TechniqueCalendar({ techniques, today, onAddResource, onOpenSheet }: Props) {
  const cal = useMemo(() => buildSeasonCalendar(techniques, today), [techniques, today])
  const [openId, setOpenId] = useState<string | null>(null)
  const idx = cal.ordered.findIndex((b) => b.technique.id === openId)
  const current = idx >= 0 ? cal.ordered[idx] : null

  const go = useCallback((delta: number) => {
    const next = cal.ordered[idx + delta]
    if (next) setOpenId(next.technique.id)
  }, [cal, idx])

  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null)
      if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) go(1)
      if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, go])

  const grid = (boxes: CalendarBox[]) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {boxes.map((b) => <Box key={b.technique.id} box={b} onOpen={() => setOpenId(b.technique.id)} />)}
    </div>
  )

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <p className="text-sm text-stone-500">{cal.label} · {cal.total} case{cal.total > 1 ? 's' : ''} ouverte{cal.total > 1 ? 's' : ''}</p>
        <Legend techniques={techniques} />
      </div>
      {cal.undated.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl">Fondamentaux & notes sans date</h2>
          {grid(cal.undated)}
        </section>
      )}
      {groupMonths(cal.months).map((g) => g.empty ? (
        <p key={g.key} className="mb-8 rounded-lg border border-dashed border-stone-300 p-3 text-sm text-stone-400">{g.label} : aucune nouvelle technique</p>
      ) : (
        <section key={g.key} className="mb-8">
          <h2 className="mb-3 font-display text-xl">{g.label}</h2>
          {grid(g.boxes)}
        </section>
      ))}
      {current && (
        <TechniqueDialog
          box={current}
          hasPrev={idx > 0}
          hasNext={idx < cal.ordered.length - 1}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          onClose={() => setOpenId(null)}
          onAddResource={onAddResource}
          onOpenSheet={onOpenSheet}
        />
      )}
    </div>
  )
}

function groupMonths(months: CalendarMonth[]) {
  const out: { key: string; label: string; empty: boolean; boxes: CalendarBox[] }[] = []
  let run: CalendarMonth[] = []
  const flush = () => {
    if (!run.length) return
    out.push({ key: run[0].key, label: run.length > 1 ? `${run[0].label} – ${run[run.length - 1].label}` : run[0].label, empty: true, boxes: [] })
    run = []
  }
  for (const m of months) {
    if (!m.boxes.length) { run.push(m); continue }
    flush()
    out.push({ key: m.key, label: m.label, empty: false, boxes: m.boxes })
  }
  flush()
  return out
}

function Box({ box, onOpen }: { box: CalendarBox; onOpen: () => void }) {
  const t = box.technique
  const color = familyColor(t.category)
  const hasVideo = techniqueResources(t).some((r) => r.embedUrl)
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Case ${box.number} — ${t.name}`}
      className={`group relative flex aspect-square flex-col overflow-hidden rounded-xl border bg-white p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${box.isToday ? 'border-accent ring-2 ring-accent/30' : 'border-stone-200'}`}
    >
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: color }} />
      <span className="flex items-start justify-between">
        <span className="font-display text-3xl leading-none" style={{ color }}>{box.number}</span>
        <span className="text-[11px] text-stone-400">{box.dayLabel ?? '—'}</span>
      </span>
      <span className="mt-auto line-clamp-3 text-sm font-medium leading-snug text-stone-900">{t.name}</span>
      <span className="mt-1 flex items-center gap-1 text-[10px] text-stone-400">
        {t.uncertain && <span className="rounded bg-amber-100 px-1 text-amber-900">à valider</span>}
        {hasVideo && <span aria-label="vidéo disponible">▶</span>}
      </span>
    </button>
  )
}

function Legend({ techniques }: { techniques: Technique[] }) {
  const families = [...new Set(techniques.map((t) => t.category).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b, 'fr'))
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500">
      {families.map((f) => <li key={f} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: familyColor(f) }} />{f}</li>)}
    </ul>
  )
}

function TechniqueDialog({ box, hasPrev, hasNext, onPrev, onNext, onClose, onAddResource, onOpenSheet }: {
  box: CalendarBox; hasPrev: boolean; hasNext: boolean; onPrev: () => void; onNext: () => void; onClose: () => void
  onAddResource: Props['onAddResource']; onOpenSheet: Props['onOpenSheet']
}) {
  const t = box.technique
  const color = familyColor(t.category)
  const resources = techniqueResources(t)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const titleId = `dlg-title-${t.id}`

  async function add(e: FormEvent) {
    e.preventDefault()
    const clean = url.trim()
    if (!isHttpUrl(clean)) { setError('Colle un lien http(s) valide (YouTube ou autre).'); return }
    setBusy(true)
    setError(null)
    try {
      await onAddResource(t.id, { title: title.trim(), url: clean })
      setTitle('')
      setUrl('')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <header className="relative px-6 pb-4 pt-6" style={{ borderTop: `6px solid ${color}` }}>
          <div className="flex items-start gap-4">
            <span className="font-display text-5xl leading-none" style={{ color }}>{box.number}</span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs text-stone-400">{t.code} · {box.dayLabel ? `appris le ${formatDateFr(t.learned_on)}` : 'date non renseignée'}{t.teacher ? ` · ${t.teacher}` : ''}</p>
              <h2 id={titleId} className="font-display text-2xl">{t.name}</h2>
              {(t.name_en || t.name_pt) && <p className="text-sm text-stone-500">{[t.name_en, t.name_pt].filter(Boolean).join(' · ')}</p>}
              <p className="mt-2 flex flex-wrap gap-1">
                {t.category && <Badge tone="accent">{t.category}</Badge>}
                <Badge>{kindLabel(t.technique_type)}</Badge>
                <Badge>{giLabel(t.gi)}</Badge>
                <Badge>{masteryLabel(t.mastery)}</Badge>
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-2 text-xl leading-none text-stone-400 hover:bg-stone-100 hover:text-ink">×</button>
          </div>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 pb-6">
          {t.uncertain && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">À valider : {t.uncertainty_note}</p>}
          {(t.position_start || t.position_end) && <p className="text-sm text-stone-600"><span className="font-medium">Position :</span> {t.position_start ?? '—'}{t.position_end ? ` → ${t.position_end}` : ''}</p>}
          <Block title="Explication" text={t.description} empty={!t.description && !t.steps ? "Pas encore d'explication rédigée : voir les notes originales ci-dessous." : null} />
          <Block title="Étapes" text={t.steps} />
          <Block title="Points de vigilance" text={t.key_points} />
          <Block title="Variantes" text={t.variants} />
          <Block title="Réactions de l'adversaire" text={t.opponent_reactions} />

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-stone-500">Vidéos & ressources</h3>
            {resources.length ? (
              <div className="space-y-3">
                {resources.map((r) => r.embedUrl ? (
                  <div key={r.url}>
                    <div className="aspect-video overflow-hidden rounded-lg bg-black">
                      <iframe className="h-full w-full" src={r.embedUrl} title={`Vidéo : ${t.name}${r.title && r.title !== 'Vidéo' ? ` — ${r.title}` : ''}`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                    </div>
                    <a className="mt-1 inline-block text-xs text-stone-500 underline" href={r.url} target="_blank" rel="noreferrer">{r.title} ↗</a>
                  </div>
                ) : (
                  <a key={r.url} className="block text-sm text-accent underline" href={r.url} target="_blank" rel="noreferrer">{r.title} ↗</a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">Aucune vidéo liée pour l'instant. <a className="text-accent underline" href={youtubeSearchUrl(t)} target="_blank" rel="noreferrer">Chercher sur YouTube ↗</a></p>
            )}
            <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
              <input className="input" placeholder="Titre (facultatif)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Titre de la ressource" />
              <input className="input" placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Lien de la vidéo ou ressource" />
              <button className="btn-secondary" disabled={busy}>{busy ? '…' : 'Ajouter'}</button>
            </form>
            {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
          </section>

          {t.original_note && (
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-stone-500">Notes originales</h3>
              <pre className="whitespace-pre-wrap rounded-lg bg-stone-50 p-3 font-mono text-xs text-stone-700">{t.original_note}</pre>
            </section>
          )}
        </div>
        <footer className="flex items-center justify-between gap-2 border-t border-stone-200 px-6 py-3">
          <button type="button" className="btn-secondary" disabled={!hasPrev} onClick={onPrev} aria-label="Case précédente">← Préc.</button>
          <button type="button" className="text-sm text-accent underline" onClick={() => onOpenSheet(t.id)}>Fiche complète</button>
          <button type="button" className="btn-secondary" disabled={!hasNext} onClick={onNext} aria-label="Case suivante">Suiv. →</button>
        </footer>
      </div>
    </div>
  )
}

function Block({ title, text, empty = null }: { title: string; text: string | null; empty?: string | null }) {
  if (!text && !empty) return null
  return (
    <section>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.15em] text-stone-500">{title}</h3>
      {text ? <p className="whitespace-pre-wrap text-sm text-stone-800">{text}</p> : <p className="text-sm text-stone-500">{empty}</p>}
    </section>
  )
}
