import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import ConquistaMedallion from '../components/ConquistaMedallion'
import GarraCard from '../components/GarraCard'
import MissionList from '../components/MissionList'
import { Chevron } from '../components/Icons'
import { useSession } from '../lib/session'
import { roleLabel } from '../lib/roles'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const COND_LABEL = { hours: 'Heures', techniques: 'Techniques', xp: 'Points' } as const

export default function Dashboard() {
  const p = useProgression()
  const { email } = useSession()
  if (!p.member) return null
  const { xp, status, garra, next, missions, conquistas } = p
  const name = p.member.display_name || (p.member.role === 'eleve' ? 'Fighter' : 'Coach')
  const unlocked = conquistas.filter((c) => c.state === 'unlocked').length

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Sprint 1 UX 2.0 : action principale, un clic vers le formulaire existant du Journal. */}
      <Link to="/journal?nouvelle=1" className="gold flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 font-display text-xl sm:inline-flex sm:w-auto">
        <span aria-hidden="true">+</span>Enregistrer un entraînement
      </Link>

      {/* MON PROFIL DE COMBATTANT */}
      <section data-home="jornada" aria-labelledby="jornada-title" className="relative overflow-hidden rounded-3xl border border-gold/30">
        <div className="absolute inset-0" aria-hidden="true"><Visual src={visualUrl('home-hero')} alt="" className="h-full w-full" /></div>
        <div className="relative grid gap-5 p-4 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:p-9">
          <div className="flex min-w-0 items-center gap-4 sm:gap-7">
            <FighterMedallion status={status.current} className="h-24 w-24 shrink-0 drop-shadow-[0_12px_30px_rgba(0,0,0,.7)] sm:h-40 sm:w-40 2xl:h-52 2xl:w-52" />
            <div className="min-w-0">
              <h2 id="jornada-title" className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon profil de combattant</h2>
              <p data-testid="active-account" className="mt-0.5 truncate text-sm text-stone-700 sm:text-base">{[name, roleLabel(p.member.role), email].filter(Boolean).join(' · ')}</p>
              <h1 className="font-fight mt-0.5 break-words text-[2rem] text-bone sm:text-5xl 2xl:text-6xl">{status.current.name}</h1>
              <span className="brush mt-1 block h-2.5 w-28 sm:w-40" aria-hidden="true" />
              <p className="font-fight mt-2 text-3xl text-gold-light not-italic sm:mt-3 sm:text-4xl">{nf(xp.total)} <span className="text-xl sm:text-2xl">points d’expérience</span></p>
              <p className="mt-1 hidden text-sm text-ash sm:block">{status.current.tagline}</p>
            </div>
          </div>
          <div className="min-w-0">
            {status.next ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="text-stone-700">Prochain statut : <strong className="font-display text-xl text-bone">{status.next.name}</strong> <span className="text-xs text-ash">· repère {status.next.belt.toLowerCase()}</span></span>
                  <span className="text-xs text-ash">{status.missing.length} condition{status.missing.length > 1 ? 's' : ''} à remplir</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-carbon/80 ring-1 ring-gold/20" role="progressbar" aria-label={`Progression vers ${status.next.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(status.progress * 100)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-blood via-gold to-gold-light transition-all duration-700" style={{ width: `${Math.max(2, status.progress * 100)}%` }} />
                </div>
                <ul className="mt-3 grid grid-cols-3 gap-2" aria-label={`Conditions pour ${status.next.name}`}>
                  {status.conditions.map((c) => (
                    <li key={c.key} className={`rounded-xl border px-2.5 py-2 ${c.met ? 'border-gold/50 bg-gold/10' : 'border-line bg-carbon/70'}`}>
                      <span className="block text-[10px] uppercase tracking-[0.12em] text-ash">{COND_LABEL[c.key]}{c.met ? ' ✓' : ''}</span>
                      <span className="block font-display text-base leading-tight text-bone sm:text-lg">{nf(c.value)} / {nf(c.target)}{c.key === 'hours' ? ' h' : ''}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-ash">Le statut n’est débloqué que lorsque les trois conditions sont remplies.</p>
              </>
            ) : <p className="text-sm text-gold-light">Statut le plus élevé du Fighting Club.</p>}
            <Link to="/progression" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-light underline-offset-4 hover:underline">Comprendre ma progression<Chevron className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* MON ENGAGEMENT */}
        <GarraCard garra={garra} settings={p.settings} onChange={p.setSettings} />

        {/* MES ACCOMPLISSEMENTS */}
        <section data-home="conquistas" aria-labelledby="conquistas-title" className="carbon flex min-w-0 flex-col rounded-3xl border border-line p-4 sm:p-6">
          <h2 id="conquistas-title" className="font-fight text-4xl text-bone sm:text-5xl">Mes accomplissements</h2>
          {next ? (
            <div className="mt-4 flex items-center gap-4">
              <ConquistaMedallion id={next.id} name={next.name} state={next.state} progress={next.progress} className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" />
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-[0.15em] text-ash">Prochaine distinction</p>
                <p className="font-display text-2xl leading-tight text-bone">{next.name}</p>
                <p className="text-sm text-gold-light">{next.meaning}</p>
                <p className="mt-1 text-xs text-ash">{next.condition}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-carbon ring-1 ring-gold/15" role="progressbar" aria-label={`Progression vers ${next.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(next.progress * 100)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-gold-dark to-gold-light" style={{ width: `${Math.max(2, next.progress * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs text-bone">{nf(next.value)} / {nf(next.target)} {next.unit}</p>
              </div>
            </div>
          ) : <p className="mt-4 text-sm text-gold-light">Toutes les distinctions accessibles sont débloquées.</p>}
          <Link to="/conquistas" className="mt-auto flex items-center justify-between gap-2 pt-4 text-sm font-semibold text-gold-light">
            <span>Voir la collection <span className="font-normal text-ash">· {unlocked}/{conquistas.length} débloquées</span></span><Chevron className="h-4 w-4" />
          </Link>
        </section>
      </div>

      {/* MES OBJECTIFS */}
      <section data-home="bora-treinar" aria-labelledby="bora-title">
        <h2 id="bora-title" className="font-fight mb-3 text-4xl text-bone sm:text-5xl">Mes objectifs</h2>
        <MissionList missions={missions} />
      </section>

      <p className="pb-2 text-center text-xs tracking-[0.2em] text-ash">ESGRIMA — <span className="text-gold">Chaque entraînement compte.</span></p>
    </div>
  )
}
