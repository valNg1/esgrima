import { useState } from 'react'
import { GARRA_LIMITS, type GarraGoals } from '../lib/fighterConfig'
import { garraObjectives, type GarraWeek } from '../lib/garra'
import type { GarraSettings } from '../lib/garraSettings'
import { formatDateFr } from '../lib/dates'

const ICON: Record<keyof GarraGoals, string> = { sessions: '🥋', newTechniques: '✦', consolidations: '🎯' }
const plural = (n: number, k: keyof GarraGoals) => `${n} ${n > 1 ? GARRA_LIMITS[k].many : GARRA_LIMITS[k].one}`

function Ring({ score }: { score: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div role="meter" aria-label="Mon engagement de la semaine" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} className="relative h-36 w-36 shrink-0 sm:h-44 sm:w-44">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#1D1A17" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="url(#garraGrad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} className="transition-[stroke-dasharray] duration-700" />
        <defs><linearGradient id="garraGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B3261E" /><stop offset=".6" stopColor="#C9A15B" /><stop offset="1" stopColor="#E6C988" /></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-fight text-5xl leading-none text-bone sm:text-6xl">{score}<span className="text-2xl text-gold-light">%</span></span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">Engagement</span>
      </div>
    </div>
  )
}

export default function GarraCard({ garra, settings, onChange }: { garra: GarraWeek; settings: GarraSettings; onChange: (s: GarraSettings) => void }) {
  const [editing, setEditing] = useState(false)
  const setGoal = (k: keyof GarraGoals, d: number) => onChange({ ...settings, goals: { ...settings.goals, [k]: settings.goals[k] + d } })
  const toggleRest = () => onChange({ ...settings, restWeeks: garra.rest ? settings.restWeeks.filter((w) => w !== garra.weekStart) : [...settings.restWeeks, garra.weekStart] })
  const obj = garraObjectives(garra)
  const remainingText = garra.remaining.map((r) => plural(r.count, r.key)).join(' et ')

  return (
    <section data-block="engagement" aria-labelledby="garra-title" className="relative overflow-hidden rounded-3xl border border-blood/40 bg-gradient-to-br from-blood/20 via-panel to-carbon p-4 sm:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-blood/20 blur-3xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Cette semaine</p>
          <h2 id="garra-title" className="font-fight text-4xl text-bone sm:text-5xl">Mon engagement</h2>
          <p className="text-xs text-ash">Du {formatDateFr(garra.weekStart)} au {formatDateFr(garra.weekEnd)} · remise à zéro chaque lundi</p>
        </div>
        <button type="button" onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-bone hover:border-gold/60">{editing ? 'Terminé' : 'Ajuster'}</button>
      </div>

      {garra.rest ? (
        <div className="relative mt-4 rounded-2xl border border-line bg-carbon/60 p-4">
          <p className="font-display text-xl text-bone">Semaine de repos 🌙</p>
          <p className="mt-1 text-sm text-ash">Récupération, vacances ou blessure : ton engagement est en pause. Tes points d’expérience, ton statut et tes accomplissements restent acquis, et ta série Ténacité n’est pas interrompue.</p>
        </div>
      ) : (
        <div className="relative mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <Ring score={garra.score ?? 0} />
          <div className="w-full min-w-0 flex-1">
            <ul className="grid gap-2" aria-label="Objectifs de la semaine">
              {obj.objectives.map((o) => (
                <li key={o.id} className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${o.done ? 'border-gold/60 bg-gold/10' : 'border-line bg-carbon/50'}`}>
                  <span aria-hidden="true" className="text-lg">{o.done ? '✅' : ICON[o.id.split('-')[0] as keyof GarraGoals]}</span>
                  <span className="flex-1 text-sm text-bone">{o.label}<span className="sr-only">{o.done ? ' : réalisé' : ' : à faire'}</span></span>
                  <span className="font-display text-base tabular-nums text-ash">{Number.isInteger(o.weight) ? o.weight : `≈ ${Math.round(o.weight)}`} %</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ash">{obj.explanation} Calcul automatique à partir de ton Journal. Une semaine incomplète n’entraîne aucune pénalité.</p>
            <p className="mt-3 text-sm font-semibold text-gold-light">{garra.complete ? 'Engagement de la semaine complet. Bravo ! 🔥' : `Encore ${remainingText} pour compléter ta semaine.`}</p>
          </div>
        </div>
      )}

      {editing && (
        <div className="relative mt-4 rounded-2xl border border-line bg-carbon/70 p-4">
          <p className="text-sm text-bone">Adapte ton challenge à ta disponibilité :</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {(Object.keys(GARRA_LIMITS) as (keyof GarraGoals)[]).map((k) => (
              <li key={k} className="flex items-center justify-between gap-2 rounded-xl bg-panel px-3 py-2">
                <span className="text-xs text-ash">{GARRA_LIMITS[k].label}</span>
                <span className="flex items-center gap-2">
                  <button type="button" aria-label={`Retirer ${k === 'sessions' ? 'un entraînement' : k === 'newTechniques' ? 'une nouvelle technique' : 'une consolidation'}`} disabled={settings.goals[k] <= GARRA_LIMITS[k].min} onClick={() => setGoal(k, -1)} className="h-8 w-8 rounded-full border border-line text-bone disabled:opacity-30">−</button>
                  <span className="w-4 text-center font-display text-lg text-bone">{settings.goals[k]}</span>
                  <button type="button" aria-label={`Ajouter ${k === 'sessions' ? 'un entraînement' : k === 'newTechniques' ? 'une nouvelle technique' : 'une consolidation'}`} disabled={settings.goals[k] >= GARRA_LIMITS[k].max} onClick={() => setGoal(k, 1)} className="h-8 w-8 rounded-full border border-line text-bone disabled:opacity-30">+</button>
                </span>
              </li>
            ))}
          </ul>
          <label className="mt-3 flex items-center gap-3 text-sm text-bone">
            <input type="checkbox" checked={garra.rest} onChange={toggleRest} className="h-5 w-5 accent-[#C9A15B]" />
            Semaine de repos (récupération, vacances ou blessure)
          </label>
          <p className="mt-2 text-[11px] text-ash">Réglages conservés sur cet appareil.</p>
        </div>
      )}
    </section>
  )
}
