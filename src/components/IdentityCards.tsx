import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import PersonaAvatar from './PersonaAvatar'
import { Chevron } from './Icons'
import { INTENSITY_LEVELS, levelFor, type PersonaLevel } from '../lib/personas'
import { formatHours, type IntensitySummary } from '../lib/practice'
import type { TechnicalBaggage } from '../lib/baggage'

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-coal" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
        <div className="h-full rounded-full bg-gradient-to-r from-gold-dark via-gold to-gold-light transition-all" style={{ width: `${Math.max(4, value * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-ash">{label}</p>
    </div>
  )
}

function Shell({ to, title, level, persona, children, cta }: { to: string; title: string; level: PersonaLevel | null; persona: ReactNode; children: ReactNode; cta: string }) {
  return (
    <Link to={to} aria-label={title} className="group carbon relative flex h-full flex-col overflow-hidden rounded-3xl border border-line p-4 transition hover:border-gold/60 active:scale-[0.99] sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative flex items-start gap-4">
        <PersonaAvatar level={level} className="h-20 w-20 shrink-0 drop-shadow-[0_8px_18px_rgba(0,0,0,.6)] sm:h-24 sm:w-24" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">{title}</p>
          <p className="font-fight mt-1 text-[2rem] text-bone sm:text-4xl">{persona}</p>
          {level && <p className="mt-1 text-sm leading-snug text-ash">{level.description}</p>}
        </div>
      </div>
      <div className="relative mt-auto pt-3">{children}</div>
      <span className="relative mt-3 flex items-center justify-end gap-1 text-xs font-semibold text-gold-light">{cta}<Chevron className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
    </Link>
  )
}

function Fig({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line/70 bg-carbon/60 px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-[0.12em] text-ash">{label}</p>
      <p className="font-display text-lg leading-tight text-bone">{value}</p>
    </div>
  )
}

export function IntensityCard({ s }: { s: IntensitySummary }) {
  const shown = s.persona
  const basis = s.average.hours
  const p = basis != null ? levelFor(INTENSITY_LEVELS, basis) : null
  return (
    <Shell to="/intensite" title="Intensité de pratique" level={shown} cta="Détail des heures"
      persona={shown ? shown.name : <span className="text-ash">Non renseigné</span>}>
      <div className="grid grid-cols-3 gap-2">
        <Fig label="Semaine" value={s.week.hours != null ? formatHours(s.week.hours) : '—'} />
        <Fig label="Moy. 4 sem." value={s.average.hours != null ? formatHours(s.average.hours) : '—'} />
        <Fig label="Saison" value={formatHours(s.season.hours)} />
      </div>
      {p ? (
        p.next ? <Meter value={p.progress} label={`${formatHours(p.remaining)}/sem. de plus pour ${p.next.name}`} /> : <Meter value={1} label="Niveau maximal — pense aussi à récupérer" />
      ) : (
        <p className="mt-3 text-xs text-ash">{s.status === 'insuffisant' ? 'Encore une semaine renseignée pour révéler ton profil.' : 'Renseigne la durée de tes séances pour révéler ton profil.'}</p>
      )}
    </Shell>
  )
}

export function BaggageCard({ b }: { b: TechnicalBaggage }) {
  return (
    <Shell to="/bagage" title="Bagage technique" level={b.level} persona={b.level.name} cta="Voir mes capsules">
      <p className="font-display text-lg text-bone">{b.count} technique{b.count > 1 ? 's' : ''} explorée{b.count > 1 ? 's' : ''}<span className="ml-2 text-sm font-normal text-ash">sur {b.taught.length} disponibles</span></p>
      {b.progress.next ? <Meter value={b.progress.progress} label={`${b.progress.remaining} de plus pour ${b.progress.next.name}`} /> : <Meter value={1} label="Niveau maximal atteint" />}
    </Shell>
  )
}
