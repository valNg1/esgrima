import { useRows } from '../hooks/useRows'
import type { SessionReport } from '../lib/sessionReport'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFighterData } from '../hooks/useFighterData'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import { Chevron } from '../components/Icons'
import { progressTile } from '../lib/profileInsights'
import { radarAxes } from '../lib/radarProfile'
import { BELT_COLORS, FAIXA } from '../lib/matrix'
import { STATUS_LEVELS } from '../lib/fighterStatus'
import RoadToBlackBelt from '../components/RoadToBlackBelt'
import TechnicalConquest from '../components/TechnicalConquest'
import { saveProgressSnapshot } from '../lib/api'
import { useEffect, useRef } from 'react'
import { todayIso } from '../lib/dates'
import SpiderChart from '../components/SpiderChart'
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
  const [params] = useSearchParams()
  const data = useFighterData()
  const { p, me, assessments, sessions, references, rating, matrixReady, rtbb, matrix, groups, declaredBelt, statusAvailable, status, stripes } = data
  const reports = useRows<SessionReport>('sessionReports', 'updated_at', false)
  const snapshots = useRows<{ month: string; score: number }>('progressSnapshots', 'month')
  const profiles = data.profiles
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
  if (!p.member || !status) return null
  const { xp } = p
  const emblem = FIGHTER_STATUSES[STATUS_LEVELS.indexOf(status.current)]
  const name = p.member.display_name || 'Combattant'
  const tile = statusAvailable ? progressTile({ ...status, stripes }) : { value: '—', detail: '', label: '' }
  const favoriteIds = new Set(rating.assessments.filter((row) => (row.preference ?? 0) >= 4).map((row) => row.technique_id))
  const favorites = (p.library ?? []).filter((item) => favoriteIds.has(item.id))
  const lastSession = sessions.rows.find((session) => reports.rows.some((report) => report.session_id === session.id))
  const lastReport = reports.rows.find((report) => report.session_id === lastSession?.id)
  const hours = xp.training.minutes / 60
  const radar = radarAxes({ techniques: rating.techniques, assessments: rating.assessments })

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
              <SpiderChart axes={radar} onSelect={(family) => navigate(`/?famille=${encodeURIComponent(family)}#conquete`)} />
              <p data-testid="profile-radar-help" className="mt-1 text-center text-[11px] text-ash">Touchez un axe pour ouvrir ses techniques dans Ma conquête technique. « — » : aucune technique évaluée (jamais comptée comme zéro).</p>
            </div>}
            <Link to="/profil-detaille" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-light underline-offset-4 hover:underline">Mon profil détaillé<Chevron className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* Road to Black Belt · Ma conquête technique (À toi de jouer retiré de l'affichage : pré-UAT PO du 12/12, moteur conservé) */}
      {matrixReady && <RoadToBlackBelt result={rtbb} snapshots={snapshots.rows.map((s) => ({ month: s.month, score: Number(s.score) }))} />}
      {matrixReady && <TechnicalConquest initialFamily={params.get('famille')} radar={radar} matrix={matrix} own={{ techniques: rating.techniques, assessments: rating.assessments }} arsenal={groups} pending={rating.pending} errors={rating.errors} onRate={(row, field, value) => void rating.rate(row, field, value)} />}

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

      <div>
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

      <p className="pb-2 text-center text-xs tracking-[0.2em] text-ash">Esgrima — <span className="text-gold">Chaque entraînement compte.</span></p>
    </div>
  )
}
