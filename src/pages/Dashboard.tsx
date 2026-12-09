import ProfileStrengths from '../components/ProfileStrengths'
import DeclaredGrade from '../components/DeclaredGrade'
import { useRows } from '../hooks/useRows'
import type { TechniqueAssessment, TrainingSession } from '../types'
import type { SessionReport } from '../lib/sessionReport'
import { oppositionStats } from '../lib/opposition'
import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import { Chevron } from '../components/Icons'
import RankUpCelebration from '../components/RankUpCelebration'
import { equivalenceSentence } from '../lib/rank'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const plural = (n: number, one: string, many: string) => `${nf(n)} ${n > 1 ? many : one}`

function Barrettes({ count }: { count: number }) {
  return (
    <ul className="mt-2 flex gap-1.5" aria-label={`Barrettes : ${count} sur 4`}>
      {[0, 1, 2, 3].map((i) => <li key={i} aria-hidden="true" className={`h-5 w-2.5 -skew-x-12 rounded-[3px] sm:h-6 sm:w-3 ${i < count ? 'bg-gold shadow-[0_0_10px_rgba(201,161,91,.6)]' : 'bg-carbon ring-1 ring-gold/25'}`} />)}
    </ul>
  )
}

function Stat({ id, value, label }: { id: string; value: string; label: string }) {
  return (
    <div data-testid={id} className="min-w-0 rounded-2xl border border-gold/25 bg-carbon/70 px-1.5 py-2.5 sm:px-3 text-center backdrop-blur-sm">
      <span className="block whitespace-nowrap font-fight text-2xl leading-none text-bone not-italic sm:text-4xl">{value}</span>
      <span className="mt-1 block text-[9px] font-semibold uppercase leading-tight tracking-[0.08em] text-ash sm:text-[10px] sm:tracking-[0.18em]">{label}</span>
    </div>
  )
}

/* Sprint 2 UX 2.0 : accueil en cinq blocs — profil, enregistrer, progression, mon jeu, mes inspirations.
 * L'engagement hebdomadaire et les objectifs sont dans Entraînement (DEC-UX2-08). */
export default function Dashboard() {
  const p = useProgression()
  const assessments = useRows<TechniqueAssessment>('assessments')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const reports = useRows<SessionReport>('sessionReports', 'updated_at', false)
  if (!p.member) return null
  const { xp, status, conquistas, rank } = p
  const name = p.member.display_name || 'Combattant'
  const favoriteIds = new Set(assessments.rows.filter((row) => (row.preference ?? 0) >= 4).map((row) => row.technique_id))
  const favorites = (p.library ?? []).filter((item) => favoriteIds.has(item.id))
  const lastSession = sessions.rows.find((session) => reports.rows.some((report) => report.session_id === session.id))
  const lastReport = reports.rows.find((report) => report.session_id === lastSession?.id)
  const confirmedFacts = reports.rows.flatMap((report) => report.events)
  const higher = oppositionStats(confirmedFacts).higher
  const techniqueNames = new Map((p.library ?? []).map((technique) => [technique.id, technique.name]))
  const reportedNames = Array.from(new Set((lastReport?.events ?? []).flatMap((event) => {
    const name = techniqueNames.get(event.technique_id)
    return name ? [name] : []
  }))).slice(0, 3)
  const hours = xp.training.minutes / 60
  const techniques = xp.capsules.count
  const unlocked = conquistas.filter((c) => c.state === 'unlocked').length

  return (
    <div className="space-y-5 lg:space-y-6">
      {!p.loading && <RankUpCelebration userId={p.member.user_id} rank={rank} />}
      {/* 1. MON PROFIL DE COMBATTANT */}
      <section data-home="profil" aria-labelledby="profil-title" className="relative overflow-hidden rounded-3xl border border-gold/30">
        <div className="absolute inset-0" aria-hidden="true"><Visual src={visualUrl('home-hero')} alt="" className="h-full w-full" /></div>
        <div className="relative grid gap-5 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:p-9">
          <div className="flex min-w-0 items-center gap-4 sm:gap-7">
            <FighterMedallion status={status.current} className="h-28 w-28 shrink-0 drop-shadow-[0_12px_30px_rgba(0,0,0,.7)] sm:h-40 sm:w-40 2xl:h-48 2xl:w-48" />
            <div className="min-w-0">
              <p id="profil-title" className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon profil de combattant</p>
              <p className="mt-0.5 truncate text-base text-stone-700 sm:text-lg">{name}</p>
              <h1 className="font-fight mt-0.5 break-words text-[2.25rem] text-bone sm:text-5xl 2xl:text-6xl">{rank.label}</h1>
              {rank.next ? <Barrettes count={rank.barrettes} /> : <span className="brush mt-1 block h-2.5 w-28 sm:w-40" aria-hidden="true" />}
              <p className="mt-2 hidden text-sm text-ash sm:block">{status.current.tagline}</p>
            </div>
          </div>
          <div className="min-w-0">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Stat id="stat-hours" value={`${nf(hours)} h`} label="Entraînement" />
              <Stat id="stat-techniques" value={nf(techniques)} label="Techniques" />
              <Stat id="stat-xp" value={nf(xp.total)} label="Points d’expérience" />
            </div>
            <DeclaredGrade />
            <ProfileStrengths />
            <details className="mt-3 text-sm text-ash">
              <summary className="cursor-pointer">Mon style de combat</summary>
              {favorites.length || reportedNames.length ? <ul className="mt-1 space-y-1">
                {favorites.length > 0 && <li><strong>Préférences notées :</strong> {favorites.slice(0, 3).map((technique) => technique.name).join(', ')}</li>}
                {reportedNames.length > 0 && <li><strong>Faits du dernier compte rendu :</strong> {reportedNames.join(', ')}</li>}
              </ul> : <p className="mt-1">Données insuffisantes. Les favoris et les faits confirmés du dernier compte rendu alimentent cette synthèse.</p>}
            </details>
            {higher.counted > 0 && <p className="mt-2 text-sm text-gold-light">Contre plus gradés : {higher.successes}/{higher.attempts} réussites · {Math.round(higher.successes / higher.attempts * 100)} %</p>}
            <Link to="/progression" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-light underline-offset-4 hover:underline">Mon profil détaillé<Chevron className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* 2. ENREGISTRER UN ENTRAÎNEMENT — action principale */}
      <section data-home="enregistrer" aria-label="Enregistrer un entraînement">
        <Link to="/journal?nouvelle=1" className="gold flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl px-6 font-display text-xl shadow-[0_10px_30px_rgba(201,161,91,.25)] sm:text-2xl">
          <span aria-hidden="true" className="text-2xl">+</span>Enregistrer un entraînement
        </Link>
      </section>

      {lastSession && lastReport && (
        <section className="carbon rounded-2xl border border-line p-4">
          <h2 className="font-display text-xl text-bone">Dernier compte rendu</h2>
          <p className="mt-1 line-clamp-2 text-sm text-ash">{lastReport.dashboard?.title || lastReport.body || 'Faits techniques confirmés'}</p>
          <Link to={`/journal#seance-${lastSession.id}`} className="mt-2 inline-flex text-sm font-semibold text-gold-light">Voir le compte rendu</Link>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
        {/* 3. MA PROGRESSION */}
        <section data-home="progression" aria-labelledby="progression-title" className="carbon min-w-0 rounded-3xl border border-line p-4 sm:p-6">
          <h2 id="progression-title" className="font-fight text-4xl text-bone sm:text-5xl">Ma progression</h2>
          {rank.next ? (
            <div className="mt-4 flex items-start gap-4">
              <FighterMedallion status={rank.next.isStatus && status.next ? status.next : status.current} className="h-16 w-16 shrink-0 opacity-80 sm:h-20 sm:w-20" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-700">{rank.next.isStatus ? 'Prochain statut' : 'Prochaine barrette'} : <strong className="whitespace-nowrap font-display text-xl text-bone sm:text-2xl">{rank.next.label}</strong></p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-carbon ring-1 ring-gold/20" role="progressbar" aria-label={`Progression vers ${rank.next.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(rank.progress * 100)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-blood via-gold to-gold-light transition-all duration-700" style={{ width: `${Math.max(2, rank.progress * 100)}%` }} />
                </div>
                <p className="mt-3 text-base text-bone"><strong className="font-display text-xl">Encore {plural(rank.remaining, 'point', 'points')}</strong></p>
                <p className="mt-1 text-sm text-ash">{equivalenceSentence(rank.equivalent, xp.historicalNotAcquired)}</p>
                {status.next && !rank.next.isStatus && <p className="mt-2 text-xs text-ash">Prochain statut : {status.next.name} à {nf(status.next.minXp)} points.</p>}
              </div>
            </div>
          ) : <p className="mt-4 text-sm text-gold-light">Statut le plus élevé du Fighting Club.</p>}

          <div className="mt-4 rounded-2xl border border-line bg-panel/70 p-3">
            <p className="text-sm text-bone"><strong className="font-display text-lg">{nf(techniques)} techniques travaillées · {plural(xp.acquired.count, 'acquise', 'acquises')}</strong> <span className="text-ash">— pratiquer ne mesure pas la maîtrise : une technique est acquise avec une vidéo sur sa fiche et une efficacité notée d’au moins 4/5 (+100 points).</span></p>
          </div>
          <Link to="/conquistas" className="mt-4 flex items-center justify-between gap-2 text-sm font-semibold text-gold-light">
            <span>Mes accomplissements <span className="font-normal text-ash">· {unlocked}/{conquistas.length}</span></span><Chevron className="h-4 w-4" />
          </Link>
        </section>

        {/* 4. MON JEU */}
        <section data-home="jeu" aria-labelledby="jeu-title" className="carbon flex min-w-0 flex-col rounded-3xl border border-line p-4 sm:p-6">
          <h2 id="jeu-title" className="font-fight text-4xl text-bone sm:text-5xl">Mon jeu</h2>
          <div className="mt-4 flex flex-1 flex-col justify-center rounded-2xl border border-dashed border-line p-5 text-center">
            <p className="font-display text-xl text-bone">Techniques favorites · {favorites.length}</p>
            {assessments.error ? <p className="text-sm text-ash">Notes indisponibles.</p> : favorites.length ? (
              <ul className="mt-3 grid gap-2 text-left sm:grid-cols-2">{favorites.map((technique) => (
                <li key={technique.id}><Link to={`/capsule/${technique.id}`} className="block rounded-xl border border-line p-2 text-sm text-gold-light">{technique.name}</Link></li>
              ))}</ul>
            ) : <p className="mt-1 text-sm text-ash">Note une technique au moins 4/5 en préférence pour la retrouver ici.</p>}
            <Link to="/bagage" className="mx-auto mt-4 inline-flex items-center gap-1 rounded-full border border-gold/50 px-4 py-2 text-sm font-semibold text-gold-light hover:bg-gold/10">Voir mon arsenal<Chevron className="h-4 w-4" /></Link>
          </div>
        </section>
      </div>

      {/* 5. MES INSPIRATIONS */}
      <section data-home="inspirations" aria-labelledby="inspi-title" className="relative overflow-hidden rounded-3xl border border-line">
        <div className="absolute inset-0 opacity-40" aria-hidden="true"><Visual src={visualUrl('inspiration-cover')} alt="" className="h-full w-full" /></div>
        <div className="relative p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="inspi-title" className="font-fight text-4xl text-bone sm:text-5xl">Mes inspirations</h2>
            <Link to="/inspiration" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-light">Ouvrir l’espace Inspiration<Chevron className="h-4 w-4" /></Link>
          </div>
          <div className="mt-4 flex snap-x gap-3 overflow-x-auto pb-1">
            <Link to="/inspiration" className="flex aspect-video w-56 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border border-dashed border-gold/50 bg-carbon/80 text-center hover:bg-gold/10 sm:w-64">
              <span aria-hidden="true" className="text-3xl text-gold">+</span>
              <span className="mt-1 font-display text-lg text-bone">Ajouter un combattant</span>
            </Link>
            <div className="flex aspect-video w-56 shrink-0 snap-start items-center justify-center rounded-2xl border border-line bg-carbon/70 p-4 text-center sm:w-64">
              <p className="text-sm text-ash">Aucun combattant suivi pour l’instant. Les vidéos de tes combattants s’afficheront ici en vignettes.</p>
            </div>
          </div>
        </div>
      </section>

      <p className="pb-2 text-center text-xs tracking-[0.2em] text-ash">Esgrima — <span className="text-gold">Chaque entraînement compte.</span></p>
    </div>
  )
}
