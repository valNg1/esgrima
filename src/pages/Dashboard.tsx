import { useRows } from '../hooks/useRows'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment, TrainingSession } from '../types'
import type { SessionReport } from '../lib/sessionReport'
import { Link, useNavigate } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import { Chevron } from '../components/Icons'
import { fighterStatus, STATUS_LEVELS } from '../lib/fighterStatus'
import { progressTile } from '../lib/profileInsights'
import { useStaffIds } from '../hooks/useStaffIds'
import { matrixCrossRefs } from '../lib/sharing'
import RoadToBlackBelt from '../components/RoadToBlackBelt'
import TechnicalConquest from '../components/TechnicalConquest'
import { useConquestRating } from '../hooks/useConquestRating'
import { roadToBlackBelt } from '../lib/roadToBlackBelt'
import { developCandidates, personalArsenal } from '../lib/arsenal'
import { recommendations } from '../lib/recommendations'
import { saveProgressSnapshot } from '../lib/api'
import { useEffect, useRef } from 'react'
import { todayIso } from '../lib/dates'
import { PlayGoals, TrainingProfileCard, Trajectory } from '../components/FighterJourney'
import { BELT_COLORS, DECLARED_TO_MATRIX, FAIXA, buildMatrix, technicalLevel } from '../lib/matrix'
import { radarAxes, trainingPriorities, type Coverage } from '../lib/radarProfile'
import { conquest } from '../lib/conquest'
import { SHORT_LABELS } from '../lib/families'
import { stripesText } from '../lib/profileInsights'
import SpiderChart from '../components/SpiderChart'
import { trainingProfile } from '../lib/trainingProfile'
import type { Belt } from '../lib/belts'
import { BADGES_PER_STRIPE, arsenalProgress } from '../lib/evaluation'
import { FIGHTER_STATUSES } from '../lib/fighterConfig'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
function Stat({ id, value, label, to, detail }: { id: string; value: string; label: string; to: string; detail?: string }) {
  return (
    <Link to={to} data-testid={id} aria-label={`${label} : ${value}${detail ? ' et ' + detail : ''}`}
      className="block min-w-0 rounded-2xl border border-gold/25 bg-carbon/70 px-1.5 py-2.5 text-center backdrop-blur-sm transition hover:border-gold/70 hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold sm:px-3">
      <span className="block whitespace-nowrap font-fight text-2xl leading-none text-bone not-italic sm:text-4xl">{value}</span>
      {detail && <span className="mt-0.5 block text-balance text-[11px] font-semibold leading-tight sm:text-xs text-gold-light">{detail}</span>}
      <span className="mt-1 block text-[9px] font-semibold uppercase leading-tight tracking-[0.08em] text-ash sm:text-[10px] sm:tracking-[0.18em]">{label}</span>
    </Link>
  )
}

/* Sprint 2 UX 2.0 : accueil en cinq blocs — profil, enregistrer, progression, mon jeu, mes inspirations.
 * L'engagement hebdomadaire et les objectifs sont dans Entraînement (DEC-UX2-08). */
export default function Dashboard() {
  const navigate = useNavigate()
  const p = useProgression()
  const assessments = useRows<TechniqueAssessment>('assessments')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const reports = useRows<SessionReport>('sessionReports', 'updated_at', false)
  const videosFeed = useRows<{ id: string; title: string; video_id: string }>('followedVideos', 'created_at', false)
  const staff = useStaffIds()
  const references = useRows<ReferenceTechnique>('references', 'name')
  const crossRefs = useRows<CrossRef>('crossRefs')
  const profiles = useRows<{ belt: Belt | null }>('practitionerProfiles')
  const snapshots = useRows<{ month: string; score: number }>('progressSnapshots', 'month')
  const me = p.member?.user_id ?? ''
  const rating = useConquestRating({ me, assessments: assessments.rows, techniques: p.library ?? [], crossRefs: crossRefs.rows })
  const matrixReady = !assessments.loading && !assessments.error && !references.loading && !crossRefs.loading && !p.loading
  const visibleLinks = matrixCrossRefs(rating.crossRefs, me, staff)
  const rtbb = roadToBlackBelt({ references: references.rows, crossRefs: visibleLinks, techniques: rating.techniques, assessments: rating.assessments })
  const saved = useRef<string | null>(null)
  const month = `${todayIso().slice(0, 7)}-01`
  useEffect(() => {
    if (!me || !matrixReady || snapshots.loading || !references.rows.length) return
    const key = `${month}|${rtbb.score}`
    const existing = snapshots.rows.find((s) => s.month === month)
    if (saved.current === key || (existing && Math.abs(Number(existing.score) - rtbb.score) < 1e-6)) return
    saved.current = key
    const stage = rtbb.currentStage?.belt ?? 'acquis'
    void (async () => {
      try {
        await saveProgressSnapshot(month, rtbb.score, stage)
        snapshots.setRows((rows) => [...rows.filter((s) => s.month !== month), { month, score: rtbb.score }].sort((x, y) => x.month.localeCompare(y.month)))
      } catch { saved.current = null }
    })()
  }, [me, matrixReady, snapshots, references.rows.length, month, rtbb.score, rtbb.currentStage?.belt])
  if (!p.member) return null
  const { xp, conquistas } = p
  const videos = videosFeed.rows
  const arsenal = arsenalProgress(rating.assessments, rating.techniques)
  const { stripes } = arsenal
  const goals = arsenal.nextGoals
  const status = fighterStatus(xp.training.minutes, stripes)
  const emblem = FIGHTER_STATUSES[STATUS_LEVELS.indexOf(status.current)]
  const statusAvailable = !p.loading && !assessments.loading && !assessments.error
  const name = p.member.display_name || 'Combattant'
  const tile = statusAvailable ? progressTile({ ...status, stripes }) : { value: '—', detail: '', label: '' }
  const favoriteIds = new Set(rating.assessments.filter((row) => (row.preference ?? 0) >= 4).map((row) => row.technique_id))
  const favorites = (p.library ?? []).filter((item) => favoriteIds.has(item.id))
  const lastSession = sessions.rows.find((session) => reports.rows.some((report) => report.session_id === session.id))
  const lastReport = reports.rows.find((report) => report.session_id === lastSession?.id)
  const hours = xp.training.minutes / 60
  const unlocked = conquistas.filter((c) => c.state === 'unlocked').length
  const matrix = buildMatrix({ references: references.rows, crossRefs: visibleLinks, assessments: rating.assessments, techniques: rating.techniques })
  const groups = personalArsenal({ techniques: rating.techniques, assessments: rating.assessments })
  const preferences = new Map(rating.assessments.flatMap((a) => (a.preference != null ? [[a.technique_id, a.preference] as const] : [])))
  const recos = recommendations({ develop: developCandidates(groups), rtbb, progress: arsenal, preferences })
  const level = references.rows.length ? technicalLevel(matrix.byBelt) : null
  const tprofile = trainingProfile({ sessions: sessions.rows, me, today: p.today })
  const declared = profiles.rows[0]?.belt ?? null
  const declaredBelt = declared ? DECLARED_TO_MATRIX[declared] : null
  const radar = radarAxes({ techniques: rating.techniques, assessments: rating.assessments })
  const conquestFamilies = conquest(matrix, { techniques: rating.techniques, assessments: rating.assessments })
  const priorities = trainingPriorities(radar, Object.fromEntries(conquestFamilies.map((f) => [f.family, { covered: f.squares.filter((q) => q.score != null).length, total: f.squares.length }])) as Coverage).slice(0, 3)

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* 1. MON PROFIL DE COMBATTANT — épuré (pré-revue PO du 12/12/2026) : visuel, nom, statut, ceinture, 3 KPI, commentaire */}
      <section data-home="profil" aria-labelledby="profil-title" className="relative overflow-hidden rounded-3xl border border-gold/30">
        <div className="absolute inset-0" aria-hidden="true"><Visual src={visualUrl('home-hero')} alt="" className="h-full w-full" /></div>
        <div className="relative grid gap-5 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:p-9">
          <div className="flex min-w-0 items-center gap-4 sm:gap-7">
            <FighterMedallion status={emblem} className="h-28 w-28 shrink-0 drop-shadow-[0_12px_30px_rgba(0,0,0,.7)] sm:h-40 sm:w-40 2xl:h-48 2xl:w-48" />
            <div className="min-w-0">
              <p id="profil-title" className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon profil de combattant</p>
              <p className="mt-0.5 truncate text-base text-stone-700 sm:text-lg">{name}</p>
              <h1 className="font-fight mt-0.5 text-[1.75rem] leading-tight text-bone [overflow-wrap:normal] min-[400px]:text-[2.1rem] sm:text-5xl 2xl:text-6xl">{statusAvailable ? status.current.name : 'Progression'}</h1>
              {!profiles.loading && <p data-testid="profile-belt" className="mt-1 text-sm text-bone">
                {declaredBelt ? <><span aria-hidden="true" className="mr-1.5 inline-block h-2.5 w-6 rounded-full border border-line align-middle" style={{ background: BELT_COLORS[declaredBelt] }} />Ceinture {FAIXA[declaredBelt]}</>
                  : <Link to="/progression" className="text-gold-light">Ceinture non renseignée · la déclarer</Link>}</p>}
            </div>
          </div>
          <div className="min-w-0">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Stat id="stat-hours" to="/journal" value={`${nf(hours)} h`} label="Volume d’entraînement" />
              <Stat id="stat-techniques" to="/bagage" value={statusAvailable ? nf(groups.fort.length) : '—'} label="Techniques maîtrisées" detail={statusAvailable ? 'score ≥ 4' : undefined} />
              <Stat id="stat-progression" to="/progression" value={tile.value} detail={tile.detail} label={tile.label ? `Ma progression · ${tile.label}` : 'Ma progression'} />
            </div>
            {statusAvailable && <div data-testid="profile-radar" className="mt-4 rounded-2xl border border-gold/25 bg-carbon/70 p-2 backdrop-blur-sm sm:p-3">
              <SpiderChart axes={radar} onSelect={(family) => navigate(`/bagage?famille=${encodeURIComponent(family)}`)} />
              <p data-testid="profile-radar-facts" className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-center text-sm text-ash">
                <span><b className="text-gold-light">{groups.potentiel.length}</b> technique{groups.potentiel.length > 1 ? 's' : ''} à potentiel</span>
                {!sessions.loading && <span>{tprofile.average == null ? 'Rythme : pas encore de semaine complète' : <>Rythme <b className="text-gold-light">{nf(tprofile.average)} h</b>/semaine</>}</span>}
              </p>
              {priorities.length > 0 && <div className="mt-3 rounded-2xl border border-line/70 p-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-gold">Priorités d’entraînement</h3>
                <ol aria-label="Priorités d’entraînement" className="mt-1 space-y-1 text-sm">
                  {priorities.map((p) => (
                    <li key={p.family} className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <button type="button" onClick={() => navigate(`/bagage?famille=${encodeURIComponent(p.family)}`)} className="font-semibold text-bone hover:text-gold-light">{SHORT_LABELS[p.family]}</button>
                      <span className="text-ash">{p.kind === 'ecart' ? <>{nf(p.value!)} / {nf(p.target)} · écart {nf(p.gap!)}</> : p.kind === 'evaluer' ? <>à évaluer · cible {nf(p.target)}</> : <>cible atteinte · à élargir</>} · {p.covered}/{p.total} fiche{p.total > 1 ? 's' : ''}</span>
                    </li>))}
                </ol>
              </div>}
            </div>}
            <Link to="/progression" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-light underline-offset-4 hover:underline">Mon profil détaillé<Chevron className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* 3. ROAD TO BLACK BELT · 4. MA CONQUÊTE TECHNIQUE · 5. À TOI DE JOUER (ESG-0102) */}
      {matrixReady && <RoadToBlackBelt result={rtbb} snapshots={snapshots.rows.map((s) => ({ month: s.month, score: Number(s.score) }))} />}
      {matrixReady && <TechnicalConquest matrix={matrix} own={{ techniques: rating.techniques, assessments: rating.assessments }} arsenal={groups} pending={rating.pending} errors={rating.errors} onRate={(row, field, value) => void rating.rate(row, field, value)} />}
      {matrixReady && <PlayGoals goals={recos} />}

      {/* 2. ENREGISTRER UN ENTRAÎNEMENT — action principale */}
      <section data-home="enregistrer" aria-label="Enregistrer un entraînement">
        <Link to="/journal?nouvelle=1" className="gold flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl px-6 font-display text-xl shadow-[0_10px_30px_rgba(201,161,91,.25)] sm:text-2xl">
          <span aria-hidden="true" className="text-2xl">+</span>Enregistrer un entraînement
        </Link>
        <Link to="/note-audio" className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-gold/50 px-6 font-semibold text-gold-light hover:bg-gold/10">
          <span aria-hidden="true">🎙</span>Note audio de séance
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
          {statusAvailable && (status.next ? (
            <p className="mt-3 text-sm text-ash">Vers <strong className="text-bone">{status.next.name}</strong> ({nf(status.next.hours)} h et {status.next.stripes} stripes) · encore {nf(status.remainingHours)} h · {stripesText(stripes, status.remainingStripes)}.</p>
          ) : <p className="mt-3 text-gold-light">Statut le plus élevé atteint.</p>)}
          {statusAvailable && !profiles.loading && <Trajectory declared={declared} stripes={stripes} badges={arsenal.badges.length} level={level} goal={recos[0]} />}
          {statusAvailable && <details className="mt-3 text-sm text-ash">
            <summary className="cursor-pointer">Prochains badges et stripes</summary>
            <p className="mt-1">{arsenal.badges.length} badge(s) · encore {BADGES_PER_STRIPE - arsenal.towardStripe} badge(s) avant la prochaine stripe.</p>
            {goals.length > 0 && <ul data-testid="next-badges" className="mt-1 space-y-1">{goals.map(goal => (
              <li key={goal.id}><Link className="text-gold-light" to={`/capsule/${goal.id}`}>{goal.name}</Link> · manque {goal.missing.join(', ').toLowerCase()}</li>
            ))}</ul>}
          </details>}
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

      {!sessions.loading && <TrainingProfileCard profile={tprofile} />}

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
            {videos.slice(0, 4).map(video => <a key={video.id} target="_blank" rel="noreferrer" href={`https://www.youtube.com/watch?v=${video.video_id}`} className="w-56 shrink-0 snap-start overflow-hidden rounded-xl border border-line">
              <img alt="" loading="lazy" className="aspect-video w-full object-cover" src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`} />
              <span className="block p-2 text-sm">{video.title}</span>
            </a>)}
          </div>
        </div>
      </section>

      <p className="pb-2 text-center text-xs tracking-[0.2em] text-ash">Esgrima — <span className="text-gold">Chaque entraînement compte.</span></p>
    </div>
  )
}
