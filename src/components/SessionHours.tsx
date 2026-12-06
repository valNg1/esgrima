import { useState } from 'react'

const QUICK = [60, 90, 120]

function formatMinutes(m: number): string {
  const h = Math.floor(m / 60)
  const r = m % 60
  if (!h) return `${r} min`
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`
}

/* Heures personnelles : le pratiquant renseigne ou confirme la durée de SA séance. */
export default function SessionHours({ minutes, onSave }: { minutes: number | null; onSave: (minutes: number) => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(minutes != null ? String(minutes) : '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save(n: number) {
    if (!Number.isFinite(n) || n <= 0 || n > 600) { setError('Indique une durée entre 1 et 600 minutes.'); return }
    setError(null)
    setBusy(true)
    try { await onSave(Math.round(n)); setEditing(false) } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }

  return (
    <div role="group" aria-label="Durée de la séance" className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      {minutes == null && !editing ? (
        <>
          <span className="text-ash">Combien de temps as-tu pratiqué ?</span>
          {QUICK.map((m) => <button key={m} type="button" disabled={busy} onClick={() => void save(m)} className="min-h-9 rounded-full border border-gold/50 px-3 text-gold-light hover:bg-gold/10">{formatMinutes(m)}</button>)}
          <button type="button" onClick={() => setEditing(true)} className="min-h-9 px-2 text-xs text-ash underline">Autre</button>
        </>
      ) : !editing ? (
        <>
          <span className="text-ash">Durée : <span className="font-semibold text-bone">{formatMinutes(minutes!)}</span></span>
          <button type="button" aria-label="Modifier la durée" onClick={() => { setValue(String(minutes)); setEditing(true) }} className="text-xs text-gold underline">Modifier</button>
        </>
      ) : (
        <>
          <input className="input w-24 text-base" inputMode="numeric" autoFocus aria-label="Durée en minutes" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void save(Number(value)) }} />
          <span className="text-ash">min</span>
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void save(Number(value))}>Valider</button>
        </>
      )}
      {error && <p role="alert" className="w-full text-xs text-red-700">{error}</p>}
    </div>
  )
}
