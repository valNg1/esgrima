import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { technicalBaggage, type ExploredCapsule } from '../lib/baggage'
import { capsuleDate, isoWeek } from '../lib/weeklyActivity'
import { weekKey } from '../lib/journal'
import { formatDateFr, todayIso } from '../lib/dates'
import { youtubeThumbnail } from '../lib/resources'
import { familyVisual } from '../lib/visuals'
import { contextLabel, recentExperiences } from '../lib/experiences'
import { experienceDisplay } from '../lib/ratings'
import type { Experience, Technique, TechniqueAssessment, TrainingSession } from '../types'
import AssessmentList, { type Assessment } from '../components/AssessmentList'
import { arsenalProgress } from '../lib/evaluation'
import { assessTechnique } from '../lib/api'
import StarRating from '../components/StarRating'
import Visual from '../components/Visual'

type View = 'enseignees' | 'pratiquees' | 'consolider' | 'positives'
const CONTEXT_ICON: Record<Experience['context'], string> = { cours: '🥋', drill: '🔁', randori: '🤼', competition: '🏆' }

interface Tile { technique: Technique; explored?: ExploredCapsule }

function Rating({ e }: { e: Experience }) {
  const d = experienceDisplay(e)
  return d.kind === 'stars' ? <StarRating value={d.stars} readOnly size="sm" label={d.label} /> : <span className="rounded-full bg-coal px-2 py-0.5 text-xs">{d.symbol} {d.label}</span>
}

function CapsuleTile({ tile }: { tile: Tile }) {
  const t = tile.technique
  const learned = tile.explored?.learnedOn ?? capsuleDate(t)
  const thumb = youtubeThumbnail(t.video_url) ?? familyVisual(t.category)
  const [broken, setBroken] = useState(false)
  return (
    <li>
      <Link to={`/capsule/${t.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-gold/60">
        <div className="relative aspect-video">
          <Visual emblem="柔" className="absolute inset-0"><span className="flex h-full items-center justify-center font-fight text-xl text-gold/40">{t.category ?? 'Esgrima'}</span></Visual>
          {thumb && !broken && <img src={thumb} alt="" loading="lazy" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />}
          <span className="absolute left-2 top-2 rounded-full bg-carbon/85 px-2 py-0.5 text-[11px] font-semibold text-gold-light">S{isoWeek(weekKey(learned))}</span>
        </div>
        <div className="p-3">
          <p className="truncate font-display text-lg leading-tight text-bone">{t.name}</p>
          <p className="text-xs text-ash">Apprise le {formatDateFr(learned)}{t.category ? ` · ${t.category}` : ''}</p>
          <div className="mt-2 flex min-h-6 items-center justify-between gap-2">
            {tile.explored ? <><Rating e={tile.explored.last} /><span className="text-[11px] text-ash">{tile.explored.count} éval.</span></> : <span className="text-xs text-ash">Pas encore évaluée</span>}
          </div>
        </div>
      </Link>
    </li>
  )
}

export default function BaggagePage() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques')
  const experiences = useRows<Experience>('experiences')
  const sessions = useRows<TrainingSession>('sessions')
  const assessments = useRows<TechniqueAssessment>('assessments')
  const staff = useStaffIds()
  const [view, setView] = useState<View>('enseignees')
  const [local, setLocal] = useState<Record<string, Partial<Assessment>>>({})
  if (!member) return null
  const me = member.user_id
  const myTech = libraryTechniques(techniques.rows, me, staff)
  const b = technicalBaggage({ techniques: myTech, experiences: experiences.rows, me, sessions: sessions.rows, today: todayIso() })
  const byId = new Map(b.explored.map((e) => [e.technique.id, e]))
  const taught: Tile[] = [...b.taught].sort((x, y) => capsuleDate(x).localeCompare(capsuleDate(y)) || x.name.localeCompare(y.name)).map((t) => ({ technique: t, explored: byId.get(t.id) }))
  const tiles: Record<View, Tile[]> = {
    enseignees: taught,
    pratiquees: b.practicedNotEvaluated.map((t) => ({ technique: t })),
    consolider: b.toConsolidate.map((e) => ({ technique: e.technique, explored: e })),
    positives: b.positive.map((e) => ({ technique: e.technique, explored: e })),
  }
  const tabs: [View, string][] = [['enseignees', 'Enseignées'], ['pratiquees', 'Pratiquées en séance'], ['consolider', 'À consolider'], ['positives', 'Évaluées positivement']]
  const mine = experiences.rows.filter((e) => e.owner_id === me && byId.has(e.technique_id))
  const recent = recentExperiences(mine, 8)
  const names = new Map(myTech.map((t) => [t.id, t.name]))
  const merged = assessments.rows.map((a) => ({ ...a, ...(local[a.technique_id] ?? {}) }))
  Object.entries(local).forEach(([id, patch]) => { if (!merged.some((a) => a.technique_id === id)) merged.push({ user_id: '', technique_id: id, efficacy: null, difficulty: null, preference: null, updated_at: '', ...patch }) })
  const arsenal = arsenalProgress(merged as TechniqueAssessment[], myTech)

  return (
    <div className="space-y-5">
      <header className="carbon rounded-3xl border border-line p-5 lg:p-7">
        <h1 className="font-fight break-words text-[2.5rem] text-bone sm:text-5xl">Mon arsenal technique</h1>
        <p className="mt-1 max-w-2xl text-sm text-ash">{myTech.length} technique{myTech.length > 1 ? 's' : ''} dans ta bibliothèque. Ton arsenal est la source de tes évaluations : il alimente automatiquement ton profil de combattant.</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link to="/" data-testid="arsenal-profile-link" className="inline-flex font-semibold text-gold-light">
            Mon profil de combattant · {arsenal.badges.length} badge{arsenal.badges.length > 1 ? 's' : ''} · {arsenal.stripes} stripe{arsenal.stripes > 1 ? 's' : ''} · {arsenal.reinforce.length} à renforcer · {arsenal.incomplete.length} à compléter
          </Link>
          <Link to="/referentiel" className="inline-flex font-semibold text-gold-light">Voir la couverture du référentiel</Link>
        </div>
      </header>

      <section aria-labelledby="noter-titre" className="card p-4 sm:p-6">
        <h2 id="noter-titre" className="font-display text-2xl text-bone">Noter mes techniques</h2>
        <p className="mt-1 text-sm text-ash">Note chaque technique sur trois axes : facilité, efficacité et expérience. 4/5 minimum sur les trois axes : badge et point fort ; un axe sous 4/5 : technique à renforcer. Cinq badges : une stripe. Chaque clic est enregistré aussitôt.</p>
        <div className="mt-3">
          {assessments.loading || techniques.loading ? <p className="text-sm text-ash">Chargement…</p> : assessments.error ? <p role="alert" className="text-sm text-red-400">Notes indisponibles : {assessments.error}</p> : (
            <AssessmentList key={assessments.rows.length} techniques={myTech}
              assessments={Object.fromEntries(assessments.rows.map((a) => [a.technique_id, { ease: a.ease ?? null, efficacy: a.efficacy, experience: a.experience ?? null, difficulty: a.difficulty, preference: a.preference } satisfies Assessment]))}
              save={async (id, patch) => {
                const [[field, value]] = Object.entries(patch) as [keyof Assessment, number][]
                await assessTechnique(id, field, value)
                setLocal((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), [field]: value } }))
              }} />
          )}
        </div>
      </section>

      <p className="text-xs text-ash">Les étoiles traduisent ton ressenti personnel lors de la pratique : elles ne certifient aucune maîtrise technique. </p>

      <div role="tablist" aria-label="Vues de mon arsenal technique" className="flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" type="button" aria-selected={view === k} onClick={() => setView(k)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${view === k ? 'gold' : 'border border-line bg-panel text-bone hover:border-gold/60'}`}>{label} · {tiles[k].length}</button>
        ))}
      </div>

      {tiles[view].length ? (
        <ul aria-label="Galerie des techniques" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {tiles[view].map((t) => <CapsuleTile key={t.technique.id} tile={t} />)}
        </ul>
      ) : <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ash">Aucune technique dans cette vue pour l’instant.</p>}

      <section className="card p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl text-bone">Mes évaluations</h2>
          {mine.length > 0 && <span className="text-xs text-ash">{mine.length} au total</span>}
        </div>
        {recent.length ? (
          <ul className="grid divide-y divide-line lg:grid-cols-2 lg:gap-x-8 lg:divide-y-0">
            {recent.map((e) => (
              <li key={e.id} className="lg:border-b lg:border-line">
                <Link to={`/capsule/${e.technique_id}`} className="flex items-center gap-3 py-3 active:bg-coal">
                  <span className="text-lg" aria-hidden="true">{CONTEXT_ICON[e.context]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-bone">{names.get(e.technique_id) ?? 'Technique'}</span>
                    <span className="text-xs text-ash">{contextLabel(e.context)} · {formatDateFr(e.experienced_on)}</span>
                  </span>
                  <Rating e={e} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="py-2 text-sm text-ash">Ouvre une technique et touche une étoile pour noter ta pratique.</p>}
      </section>
    </div>
  )
}
