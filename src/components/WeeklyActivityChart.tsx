import { useState } from 'react'
import type { WeekRow } from '../lib/weeklyActivity'

const fmt = (h: number) => `${h.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h`

export default function WeeklyActivityChart({ rows, onSaveHours, className = 'space-y-2' }: { rows: WeekRow[]; onSaveHours?: (weekStart: string, hours: number) => Promise<void>; className?: string }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function open(r: WeekRow) {
    setEditing(r.weekStart)
    setValue(r.hours != null ? String(r.hours).replace('.', ',') : '')
    setError(null)
  }
  async function save(weekStart: string) {
    const n = Number(value.replace(',', '.'))
    if (!value.trim() || Number.isNaN(n) || n < 0 || n > 60) { setError('Indique un nombre d’heures entre 0 et 60.'); return }
    if (!onSaveHours) return
    setBusy(true)
    try { await onSaveHours(weekStart, Math.round(n * 10) / 10); setEditing(null) } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }

  return (
    <ul className={className}>
      {rows.map((r) => (
        <li key={r.weekStart} aria-label={`${r.label} ${r.period}`} className="rounded-xl px-1 py-1">
          <div className="flex items-center gap-3">
            <div className="w-[4.5rem] shrink-0 leading-tight">
              <p className="text-sm font-semibold">{r.label}</p>
              <p className="text-[10px] text-stone-400">{r.period}</p>
            </div>
            <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-sand">
              <div role="meter" aria-label={`Heures ${r.label}`} aria-valuemin={0} aria-valuemax={60} aria-valuenow={r.hours ?? 0}
                className="h-full rounded-full bg-brand-green transition-all" style={{ width: `${Math.max(r.hours ? 6 : 0, r.ratio * 100)}%` }} />
            </div>
            {onSaveHours ? (
              <button type="button" onClick={() => open(r)} aria-label={`Modifier les heures ${r.label}`}
                className={`min-h-9 w-12 shrink-0 rounded-lg text-right text-sm tabular-nums ${r.hours != null ? 'font-semibold' : 'bg-sand text-center text-brand-blue'}`}>{r.hours != null ? fmt(r.hours) : <>+ h<span className="sr-only"> heures à renseigner</span></>}</button>
            ) : (
              <span className={`w-12 shrink-0 text-right text-sm tabular-nums ${r.hours != null ? 'font-semibold' : 'text-stone-300'}`}>{r.hours != null ? fmt(r.hours) : '—'}</span>
            )}
            <span className={`flex w-9 shrink-0 items-center justify-end gap-1 text-xs tabular-nums ${r.capsules ? 'font-semibold text-ink' : 'text-stone-300'}`}>
              <span className="inline-block h-2 w-2 rounded-sm bg-brand-yellow" aria-hidden="true" />{r.capsules}<span className="sr-only"> technique{r.capsules > 1 ? 's' : ''} ajoutée{r.capsules > 1 ? 's' : ''}</span>
            </span>
          </div>
          {editing === r.weekStart && (
            <div className="mt-2 flex items-center gap-2 pl-[4.75rem]">
              <input className="input w-24 text-base" inputMode="decimal" autoFocus value={value} onChange={(e) => setValue(e.target.value)} aria-label={`Heures d'entraînement ${r.label}`}
                onKeyDown={(e) => { if (e.key === 'Enter') void save(r.weekStart) }} />
              <span className="text-sm text-stone-500">h cette semaine</span>
              <button type="button" className="btn-primary" disabled={busy} onClick={() => void save(r.weekStart)}>OK</button>
              {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
