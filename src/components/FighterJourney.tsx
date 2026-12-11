/* Fighter Journey (ESG-0071, ESG-0072, ESG-0073) et trajectoire (ESG-0067) : blocs de l'Accueil.
   Le grade JJB déclaré n'est jamais calculé ; le niveau technique estimé est descriptif (programme en cours, couverture) ;
   le statut ESGRIMA reste celui des règles en vigueur. */
import { Link } from 'react-router-dom'
import { Chevron } from './Icons'
import { BELTS, type Belt } from '../lib/belts'
import { BELT_COLORS, DECLARED_TO_MATRIX, FAIXA, MATRIX_BELTS, type MatrixBelt } from '../lib/matrix'
import type { TrainingProfile } from '../lib/trainingProfile'

const h = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h`
const Dot = ({ belt }: { belt: MatrixBelt }) => <span aria-hidden="true" className="inline-block h-2.5 w-5 rounded-full border border-line align-middle" style={{ background: BELT_COLORS[belt] }} />

export function FighterIdentity({ declared, level, status }: { declared: Belt | null; level: { belt: MatrixBelt; n: number; N: number } | null; status: string }) {
  const d = declared ? DECLARED_TO_MATRIX[declared] : null
  return (
    <ul aria-label="Identité du combattant" className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
      <li className="rounded-xl border border-line bg-carbon/60 p-2"><span className="block text-[10px] uppercase tracking-[0.15em] text-ash">Grade JJB déclaré</span>
        <span className="text-bone">{d ? <><Dot belt={d} /> {FAIXA[d]} <span className="text-ash">({BELTS[declared!]})</span></> : 'Non renseigné'}</span></li>
      <li className="rounded-xl border border-line bg-carbon/60 p-2"><span className="block text-[10px] uppercase tracking-[0.15em] text-ash">Niveau technique estimé</span>
        <span className="text-bone">{level ? <><Dot belt={level.belt} /> Programme {FAIXA[level.belt]} en cours · {level.n}/{level.N}</> : 'Référentiel indisponible'}</span></li>
      <li className="rounded-xl border border-line bg-carbon/60 p-2"><span className="block text-[10px] uppercase tracking-[0.15em] text-ash">Statut ESGRIMA</span>
        <span className="text-bone">{status}</span></li>
    </ul>
  )
}

const KIND: Record<string, string> = { jeu: 'Développer mon jeu', fondamentaux: 'Consolider mes fondamentaux', distinction: 'Prochaine distinction' }
type Goal = { id: string; kpi: string; title: string; action: string; to: string; note?: string }

export function PlayGoals({ goals }: { goals: Goal[] }) {
  return (
    <section data-home="jouer" aria-labelledby="jouer-title" className="rounded-3xl border border-gold/50 bg-gold/10 p-4 sm:p-6">
      <h2 id="jouer-title" className="font-fight text-4xl text-bone sm:text-5xl">À toi de jouer</h2>
      {goals.length ? <ol className="mt-3 grid gap-3 md:grid-cols-3">
        {goals.map((g) => (
          <li key={g.id} className="flex flex-col rounded-2xl border border-line bg-carbon/80 p-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-gold">{KIND[g.id] ?? 'Objectif'} · {g.kpi}</span>
            <span className="mt-1 flex-1 font-display text-lg leading-snug text-bone">{g.title}</span>
            {g.note && <span className="mt-1 text-xs text-ash">{g.note}</span>}
            <Link to={g.to} className="mt-3 inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-gold/60 px-3 text-sm font-semibold text-gold-light hover:bg-gold/10">{g.action}<Chevron className="h-4 w-4" /></Link>
          </li>
        ))}
      </ol> : <p className="mt-2 text-sm text-ash">Pas encore de recommandation : note tes premières techniques dans Ma conquête technique.</p>}
    </section>
  )
}

export function TrainingProfileCard({ profile }: { profile: TrainingProfile }) {
  const max = Math.max(1, ...profile.weeks.map((w) => w.hours))
  return (
    <section data-home="entrainement-profil" aria-labelledby="tp-title" className="carbon min-w-0 rounded-3xl border border-line p-4 sm:p-6">
      <h2 id="tp-title" className="font-fight text-3xl text-bone sm:text-4xl">Mon profil d’entraînement</h2>
      {profile.average == null ? <p className="mt-2 text-sm text-ash">Pas encore de semaine complète enregistrée : ton profil apparaîtra après ta première semaine complète.</p> : <>
        <p className="mt-2 font-display text-2xl capitalize text-gold-light">{profile.label}</p>
        <p className="text-sm text-bone">{h(profile.average)} par semaine en moyenne sur {profile.weeksCounted} semaine{profile.weeksCounted > 1 ? 's' : ''} complète{profile.weeksCounted > 1 ? 's' : ''}</p>
        {profile.trend && <p className="text-sm text-ash">Tendance : {profile.trend.direction} ({profile.trend.delta >= 0 ? '+' : '−'}{h(Math.abs(profile.trend.delta))} vs les 4 semaines précédentes)</p>}
      </>}
      <p className="mt-1 text-sm text-ash">Cette semaine : {h(profile.current.hours)} ({profile.current.sessions} séance{profile.current.sessions > 1 ? 's' : ''})</p>
      <ol aria-label="Historique des 8 dernières semaines complètes" className="mt-3 flex h-20 items-end gap-1.5">
        {[...profile.weeks].reverse().map((w) => (
          <li key={w.weekStart} className="flex flex-1 flex-col items-center justify-end gap-1" title={`Semaine du ${w.weekStart}`}>
            {w.state === 'missing'
              ? <span className="w-full rounded border border-dashed border-line text-center text-[10px] leading-6 text-line">—</span>
              : <span className="w-full rounded-t bg-gold/70" style={{ height: `${Math.max(3, (w.hours / max) * 56)}px` }} aria-label={`${h(w.hours)}`} />}
            <span className="text-[9px] text-ash">{w.weekStart.slice(8, 10)}/{w.weekStart.slice(5, 7)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[11px] text-ash">— : pas de données (avant ta première séance) · barre basse : semaine sans entraînement.</p>
    </section>
  )
}

export function Trajectory({ declared, stripes, badges, level, goal }: {
  declared: Belt | null; stripes: number; badges: number; level: { belt: MatrixBelt; n: number; N: number } | null; goal: { title: string } | undefined
}) {
  const current = declared ? DECLARED_TO_MATRIX[declared] : null
  const next = current ? MATRIX_BELTS[MATRIX_BELTS.indexOf(current) + 1] ?? null : null
  const items: [string, string][] = [
    ['Grade actuel', current ? `${FAIXA[current]} (déclaré)` : 'Non renseigné'],
    ['Prochaine ceinture', next ? FAIXA[next] : current ? 'Plus haut grade atteint' : 'Déclare ton grade pour la voir'],
    ['Stripes acquises', String(stripes)],
    ['Badges acquis', String(badges)],
    ['Compétences restant à maîtriser', level ? `${level.N - level.n} sur le programme ${FAIXA[level.belt]}` : '—'],
    ['Prochain objectif', goal?.title ?? '—'],
  ]
  return (
    <ul aria-label="Trajectoire vers la prochaine ceinture" className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => <li key={k} className="flex justify-between gap-2 border-b border-line py-1"><span className="text-ash">{k}</span><span className="text-right text-bone">{v}</span></li>)}
    </ul>
  )
}
