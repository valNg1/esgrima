import { Link } from 'react-router-dom'
import { useStaffIds } from '../hooks/useStaffIds'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { todayIso } from '../lib/dates'
import { formatHours } from '../lib/practice'
import { computeFighterXp, statusOf } from '../lib/fighterXp'
import { buildFighterActions } from '../lib/fighterActions'
import { featureOfTheDay } from '../lib/gifts'
import { visibleGifts } from '../lib/env'
import { visualUrl } from '../lib/visuals'
import type { Experience, GiftEvent, GiftItem, Technique, TrainingSession } from '../types'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import { Chevron } from '../components/Icons'

export default function Dashboard() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const experiences = useRows<Experience>('experiences')
  const gifts = useRows<GiftEvent>('giftEvents')
  const catalog = useRows<GiftItem>('giftCatalog')
  const staff = useStaffIds()
  if (!member) return null

  const me = member.user_id
  const myTech = libraryTechniques(techniques.rows, me, staff)
  const xp = computeFighterXp({ sessions: sessions.rows, experiences: experiences.rows, techniques: myTech, me, today })
  const status = statusOf(xp)
  const actionsToPlay = buildFighterActions({ sessions: sessions.rows, experiences: experiences.rows, techniques: myTech, me, today, xp, status })
  const feature = featureOfTheDay(visibleGifts(catalog.rows.filter((g) => g.status === 'valide')), today)
  const unopened = gifts.rows.filter((g) => g.owner_id === me && g.gift_id && !g.opened_at).length
  const name = member.display_name || (member.role === 'eleve' ? 'Fighter' : 'Coach')
  const nf = (n: number) => n.toLocaleString('fr-FR')

  return (
    <div className="space-y-5 lg:space-y-6">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section data-home="identite" aria-label="Fighter Identity" className="relative overflow-hidden rounded-3xl border border-gold/30">
          <div className="absolute inset-0" aria-hidden="true"><Visual src={visualUrl('home-hero')} alt="" className="h-full w-full" /></div>
          <div className="relative flex flex-col gap-4 p-4 sm:gap-7 sm:p-7 lg:p-9"><div className="flex items-center gap-4 sm:gap-7">
            <FighterMedallion status={status.current} className="h-24 w-24 shrink-0 drop-shadow-[0_12px_30px_rgba(0,0,0,.7)] sm:h-44 sm:w-44 lg:h-52 lg:w-52" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Fighting Club ESGRIMA</p>
              <p className="mt-0.5 truncate text-base text-stone-700 sm:text-lg">{name}</p>
              <h1 className="font-fight mt-0.5 break-words text-[2rem] text-bone sm:text-5xl lg:text-6xl 2xl:text-7xl">{status.current.name}</h1>
              <span className="brush mt-1 block h-2.5 w-28 sm:w-40" aria-hidden="true" />
              <p className="font-fight not-italic mt-2 text-3xl text-gold-light sm:mt-4 sm:text-4xl">{nf(xp.total)} <span className="text-xl sm:text-2xl">XP</span></p>
            </div>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-ash">{status.current.tagline}</p>
              {status.next ? (
                <div className="mt-3">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-stone-700">Prochain statut : <strong className="font-display text-lg text-bone">{status.next.name}</strong></span>
                    <span className="shrink-0 font-semibold text-gold-light">encore {nf(status.remaining)} XP</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-carbon/80 ring-1 ring-gold/20" role="progressbar" aria-label={`Progression vers ${status.next.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(status.progress * 100)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-gold-dark via-gold to-gold-light transition-all duration-700" style={{ width: `${Math.max(3, status.progress * 100)}%` }} />
                  </div>
                  {status.needs.training > 0 && status.next.minTraining > 0 && <p className="mt-2 text-xs text-ash">{status.next.name} demande aussi {nf(status.next.minTraining)} XP d’entraînement (il t’en manque {nf(status.needs.training)}).</p>}
                  {status.needs.technical > 0 && status.next.minTechnical > 0 && <p className="mt-1 text-xs text-ash">{status.next.name} demande aussi {nf(status.next.minTechnical)} XP techniques (il t’en manque {nf(status.needs.technical)}).</p>}
                </div>
              ) : <p className="mt-3 text-sm text-gold-light">Statut le plus élevé du Fighting Club.</p>}
            </div>
          </div>
        </section>

        <section data-home="accomplissements" aria-label="Mes accomplissements" className="grid grid-cols-2 gap-3 xl:grid-cols-1">
          <h2 className="sr-only">Mes accomplissements</h2>
          <Link to="/intensite" aria-label={`Tatami : ${formatHours(xp.training.minutes / 60)}, ${xp.training.xp} XP`} className="carbon group flex flex-col justify-between rounded-3xl border border-line p-4 transition hover:border-gold/60 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Temps sur le tatami</span>
            <span className="font-fight not-italic mt-2 text-4xl text-bone sm:text-5xl">{formatHours(xp.training.minutes / 60)}</span>
            <span className="mt-1 flex items-center justify-between text-sm"><span className="font-semibold text-gold-light">+{nf(xp.training.xp)} XP</span><Chevron className="h-4 w-4 text-ash transition group-hover:translate-x-0.5" /></span>
            {xp.training.missingDuration > 0 && <span className="mt-1 text-[11px] text-ash">{xp.training.missingDuration} séance{xp.training.missingDuration > 1 ? 's' : ''} sans durée</span>}
          </Link>
          <Link to="/bagage" aria-label={`Capsules complétées : ${xp.capsules.count}, ${xp.technical} XP`} className="carbon group flex flex-col justify-between rounded-3xl border border-line p-4 transition hover:border-gold/60 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Capsules complétées</span>
            <span className="font-fight not-italic mt-2 text-4xl text-bone sm:text-5xl">{xp.capsules.count}<span className="ml-2 text-base font-normal not-italic text-ash">/ {myTech.length}</span></span>
            <span className="mt-1 flex items-center justify-between text-sm"><span className="font-semibold text-gold-light">+{nf(xp.technical)} XP</span><Chevron className="h-4 w-4 text-ash transition group-hover:translate-x-0.5" /></span>
            {xp.consolidations.count > 0 && <span className="mt-1 text-[11px] text-ash">dont {xp.consolidations.count} consolidation{xp.consolidations.count > 1 ? 's' : ''}</span>}
          </Link>
        </section>
      </div>

      <section data-home="a-toi-de-jouer" aria-label="À toi de jouer">
        <h2 className="font-fight mb-3 text-3xl text-bone">À toi de jouer</h2>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {actionsToPlay.map((a, k) => (
            <li key={a.key} className="min-w-0">
              <Link to={a.to} className={`group flex h-full items-center gap-3 rounded-2xl border p-4 transition hover:border-gold/60 active:scale-[0.99] ${k === 0 ? 'border-gold/50 bg-gradient-to-br from-gold/15 to-panel' : 'border-line bg-panel'}`}>
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-carbon text-xl">{ACTION_ICON[a.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight text-bone">{a.title}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-ash">{a.benefit}</span>
                </span>
                <span className="gold shrink-0 rounded-full px-2.5 py-1 text-xs font-bold">{a.xp}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section data-home="vie-du-club" aria-label="Vie du Fighting Club">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ash">Vie du Fighting Club</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ClubLink to="/planning" icon="📅" title="Planning du club" detail="Infinity Combat · horaires officiels" />
          <ClubLink to="/culture" icon="📖" title="Culture JJB" detail={feature ? `À la une : ${feature.title}` : "L'histoire et l'esprit du JJB"} />
          <ClubLink to="/presentes" icon="🎁" title="Presentes" detail={unopened ? `${unopened} cadeau${unopened > 1 ? 'x' : ''} à ouvrir` : 'Ta collection de cadeaux'} />
        </div>
      </section>
    </div>
  )
}

const ACTION_ICON: Record<string, string> = { session: '⏱', consolidate: '🎯', capsule: '🥋', train: '📅' }

function ClubLink({ to, icon, title, detail }: { to: string; icon: string; title: string; detail: string }) {
  return (
    <Link to={to} aria-label={`${title} — ${detail}`} className="flex items-center gap-3 rounded-2xl border border-line bg-panel/70 px-4 py-3 transition hover:border-gold/50">
      <span aria-hidden="true" className="text-xl">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-bone">{title}</span><span className="block truncate text-xs text-ash">{detail}</span></span>
      <Chevron className="h-4 w-4 shrink-0 text-ash" />
    </Link>
  )
}
