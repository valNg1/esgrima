import { useMemo } from 'react'
import type { Technique } from '../types'
import { buildSeasonCalendar, familyColor, type CalendarBox, type CalendarMonth } from '../lib/seasonCalendar'
import { techniqueResources } from '../lib/resources'

interface Props {
  techniques: Technique[]
  today: string
  onOpen: (techniqueId: string) => void
  experienceCounts?: Record<string, number>
}

export default function TechniqueCalendar({ techniques, today, onOpen, experienceCounts = {} }: Props) {
  const cal = useMemo(() => buildSeasonCalendar(techniques, today), [techniques, today])

  const grid = (boxes: CalendarBox[]) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {boxes.map((b) => <Box key={b.technique.id} box={b} count={experienceCounts[b.technique.id] ?? 0} onOpen={() => onOpen(b.technique.id)} />)}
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

function Box({ box, count, onOpen }: { box: CalendarBox; count: number; onOpen: () => void }) {
  const t = box.technique
  const color = familyColor(t.category)
  const hasVideo = techniqueResources(t).some((r) => r.embedUrl)
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Case ${box.number} — ${t.name}${count ? ` — ${count} expérience${count > 1 ? 's' : ''}` : ''}`}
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
        {count > 0 && <span className="ml-auto rounded-full bg-brand-green px-1.5 text-white">{count}</span>}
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
