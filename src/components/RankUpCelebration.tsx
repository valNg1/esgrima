import { useEffect, useMemo, useState } from 'react'
import type { RankState } from '../lib/rank'

/* Lot A : célébration au franchissement d'une barrette ou d'un statut.
 * Mémorisée par compte sur l'appareil : jamais rejouée à chaque connexion ; à la première visite, les paliers
 * déjà acquis sont enregistrés sans animation. À n'afficher qu'une fois les données chargées. */
const keyFor = (userId: string) => `esgrima-rank-seen:${userId}`

function readSeen(userId: string): number | null {
  try {
    const v = localStorage.getItem(keyFor(userId))
    return v === null ? null : Number(v)
  } catch {
    return null
  }
}
function writeSeen(userId: string, key: number) {
  try { localStorage.setItem(keyFor(userId), String(key)) } catch { /* stockage indisponible : pas d'animation */ }
}

export default function RankUpCelebration({ userId, rank }: { userId: string; rank: RankState }) {
  const seen = useMemo(() => readSeen(userId), [userId])
  const [dismissed, setDismissed] = useState<number | null>(null)

  useEffect(() => {
    if (seen === null || !Number.isFinite(seen) || rank.key < seen) writeSeen(userId, rank.key)
  }, [userId, rank.key, seen])

  const visible = seen !== null && Number.isFinite(seen) && rank.key > seen && dismissed !== rank.key
  if (!visible) return null
  const shown = rank
  const isStatus = shown.barrettes === 0
  const close = () => { writeSeen(userId, shown.key); setDismissed(shown.key) }
  const title = isStatus ? 'Nouveau statut' : 'Nouvelle barrette'

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="rankup-title">
      <div className="rankup relative w-full max-w-sm overflow-hidden rounded-3xl border border-gold/60 bg-panel p-7 text-center shadow-[0_0_80px_rgba(201,161,91,.35)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#009C3B] via-gold to-[#FFDF00]" aria-hidden="true" />
        <p id="rankup-title" className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">{title}</p>
        <p className="font-fight mt-3 text-5xl text-bone">{shown.label}</p>
        {!isStatus && (
          <ul className="mt-4 flex justify-center gap-2" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <li key={i} className={`h-6 w-3 -skew-x-12 rounded-sm ${i < shown.barrettes ? 'bg-gold' : 'bg-carbon ring-1 ring-line'}`} />)}
          </ul>
        )}
        <p className="mt-4 text-sm text-ash">{isStatus ? shown.status.tagline : 'Le travail paie. Continue sur ta lancée.'}</p>
        <button type="button" onClick={close} className="gold mt-6 w-full rounded-2xl px-5 py-3 font-display text-lg">Continuer</button>
      </div>
    </div>
  )
}
