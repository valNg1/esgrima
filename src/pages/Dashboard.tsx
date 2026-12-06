import { Link } from 'react-router-dom'
import { useStaffIds } from '../hooks/useStaffIds'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { formatDateFr, todayIso } from '../lib/dates'
import { currentSeason } from '../lib/season'
import { intensitySummary } from '../lib/practice'
import { technicalBaggage } from '../lib/baggage'
import { buildPlayActions } from '../lib/playActions'
import { categoryMeta, featureOfTheDay } from '../lib/gifts'
import { visibleGifts } from '../lib/env'
import { visualUrl } from '../lib/visuals'
import type { ActionItem, Experience, GiftEvent, GiftItem, Lesson, Season, Technique, TrainingSession } from '../types'
import Visual from '../components/Visual'
import PlayActions from '../components/PlayActions'
import { BaggageCard, IntensityCard } from '../components/IdentityCards'
import { Chevron } from '../components/Icons'

export default function Dashboard() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const lessons = useRows<Lesson>('lessons', 'planned_date')
  const seasons = useRows<Season>('seasons', 'start_date', false)
  const actions = useRows<ActionItem>('actions')
  const experiences = useRows<Experience>('experiences')
  const gifts = useRows<GiftEvent>('giftEvents')
  const catalog = useRows<GiftItem>('giftCatalog')
  const staff = useStaffIds()
  if (!member) return null

  const me = member.user_id
  const myTech = libraryTechniques(techniques.rows, me, staff)
  const season = currentSeason(seasons.rows.filter((s) => s.owner_id === me), today)
  const intensity = intensitySummary({ sessions: sessions.rows, me, today, seasonStart: season?.start_date })
  const baggage = technicalBaggage({ techniques: myTech, experiences: experiences.rows, me })
  const play = buildPlayActions({ today, me, role: member.role, sessions: sessions.rows, techniques: myTech, experiences: experiences.rows, gifts: gifts.rows, actions: actions.rows, lessons: lessons.rows })
  const feature = featureOfTheDay(visibleGifts(catalog.rows.filter((g) => g.status === 'valide')), today)
  const first = member.display_name ? `, ${member.display_name}` : ''

  return (
    <div className="space-y-5 lg:space-y-6">
      <div data-home="hero">
        <Visual src={visualUrl('home-hero')} alt="Pratiquants de Jiu-Jitsu brésilien" className="-mx-4 -mt-4 h-64 sm:mx-0 sm:mt-0 sm:h-72 sm:rounded-3xl lg:h-80">
          <div className="flex h-full flex-col justify-end px-5 pb-6 lg:px-10 lg:pb-9">
            <p className="text-sm text-ash">{formatDateFr(today)} · Olá{first} 👋</p>
            <h1 className="font-fight mt-2 text-[2.6rem] text-bone sm:text-5xl lg:text-6xl">Sur le tatami,<br />chaque détail<br className="lg:hidden" /> compte.</h1>
            <span className="brush mt-1 block h-3 w-40" aria-hidden="true" />
          </div>
        </Visual>
      </div>

      <section data-home="identite" aria-label="Mon identité sportive" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <IntensityCard s={intensity} />
        <BaggageCard b={baggage} />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:items-start">
        <PlayActions actions={play} />

        <section data-home="planning" aria-label="Planning du club" className="min-w-0">
          <h2 className="font-fight mb-3 hidden text-2xl text-bone xl:block">Planning</h2>
          <Link to="/planning" className="carbon flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-gold/60">
            <span className="text-gold" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></svg></span>
            <span className="flex-1"><span className="block font-display text-xl text-bone">Planning du club</span><span className="text-xs text-ash">Infinity Combat · horaires officiels</span></span>
            <Chevron className="h-5 w-5 text-ash" />
          </Link>
        </section>
      </div>

      <section data-home="decouverte" aria-labelledby="discover-title">
        <h2 id="discover-title" className="font-fight mb-3 text-2xl text-bone">Découverte</h2>
        <Link to="/culture" className="block">
          <Visual src={feature?.media_url && /\.(jpe?g|png|webp|avif)$/i.test(feature.media_url) ? feature.media_url : visualUrl('culture-cover')} emblem={feature ? categoryMeta(feature.category).emoji : '柔'} className="h-48 rounded-3xl border border-line sm:h-56 [&_img]:sepia-[.35]">
            <div className="flex h-full flex-col justify-end p-5 lg:p-7">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{feature ? `Culture JJB · À la une · ${categoryMeta(feature.category).label}` : 'Culture JJB'}</span>
              <span className="mt-1 font-display text-2xl leading-tight text-bone sm:text-3xl">{feature ? feature.title : "L'histoire, la culture et l'esprit du JJB"}</span>
              {feature?.teaser && <span className="mt-1 line-clamp-2 max-w-3xl text-sm text-stone-700">{feature.teaser}</span>}
            </div>
          </Visual>
        </Link>
      </section>
    </div>
  )
}
