import ExpertProgress from '../components/ExpertProgress'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { SWITCH_DATE, CONQUISTAS, FIGHTER_STATUSES, GARRA_DEFAULT_GOALS, HOURS_PER_YEAR, PRACTICE_ASSUMPTION, XP_RULES } from '../lib/fighterConfig'
import { RANKS, barretteThresholds, POINTS_PER_HOUR, equivalenceSentence } from '../lib/rank'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS } from '../lib/personas'
import FighterMedallion from '../components/FighterMedallion'
import ConquistaMedallion from '../components/ConquistaMedallion'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

function Block({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <section className="card p-4 sm:p-6">
      {kicker && <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">{kicker}</p>}
      <h2 className="font-display text-2xl text-bone">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </section>
  )
}

const SWITCH_LABEL = new Date(`${SWITCH_DATE}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function ProgressionPage() {
  const p = useProgression()
  if (!p.member) return null
  const currentIdx = FIGHTER_STATUSES.findIndex((s) => s.id === p.status.current.id)
  const r = p.rank
  const plural = (n: number, one: string, many: string) => `${nf(n)} ${n > 1 ? many : one}`
  const garraTotal = GARRA_DEFAULT_GOALS.sessions + GARRA_DEFAULT_GOALS.newTechniques + GARRA_DEFAULT_GOALS.consolidations
  const practiced = p.xp.capsules.count
  const range = (l: { name: string }[]) => `${l[0].name} → ${l.at(-1)!.name}`

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="carbon rounded-3xl border border-gold/30 p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Esgrima — Chaque entraînement compte</p>
        <h1 className="font-fight mt-1 text-4xl text-bone sm:text-6xl">Comprendre ma progression</h1>
        <p className="mt-2 max-w-3xl text-sm text-ash">Ton parcours martial se construit séance après séance. Voici, simplement, comment Esgrima le mesure — et ce qu’il ne prétend pas mesurer.</p>
      </header>

      <ExpertProgress techniques={p.library ?? []} />

      {/* ESG-0039 : situation personnelle en tête de page, calculée par le moteur existant. */}
      <section aria-labelledby="ou-titre" className="card border-gold/40 p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Ma situation aujourd’hui</p>
        <h2 id="ou-titre" className="font-display text-2xl text-bone">Où j’en suis</h2>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <FighterMedallion status={p.status.current} className="h-16 w-16 shrink-0" />
          <div>
            <p className="font-display text-3xl leading-none text-bone">{r.label}</p>
            <p className="mt-1 text-sm text-ash">{nf(r.xp)} points{r.next ? ` · barrettes ${r.barrettes} sur 4` : ''}</p>
          </div>
        </div>
        {r.next ? (
          <div className="mt-4 rounded-2xl border border-line bg-carbon/60 p-3">
            <p className="text-sm text-bone">{r.next.isStatus ? 'Prochain statut' : 'Prochaine barrette'} : <strong className="font-display text-lg">{r.next.label}</strong> <span className="text-ash">à {nf(r.next.at)} points</span></p>
            <div role="progressbar" aria-label={`Progression vers ${r.next.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(r.progress * 100)} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-gold" style={{ width: `${r.progress * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-ash">Encore {plural(r.remaining, 'point', 'points')}, {equivalenceSentence(r.equivalent, p.xp.historicalNotAcquired)}</p>
          </div>
        ) : <p className="mt-4 text-sm text-gold-light">Tu as atteint le statut le plus élevé.</p>}
        <p className="mt-4 text-sm text-ash">
          Tu as <strong className="text-bone">{p.library.length} techniques dans ta bibliothèque</strong> et <strong className="text-bone">{practiced} technique{practiced > 1 ? 's' : ''} pratiquée{practiced > 1 ? 's' : ''}</strong>.
          Dont <strong className="text-bone">{p.xp.acquired.count} acquise{p.xp.acquired.count > 1 ? 's' : ''}</strong> : une technique est acquise quand sa fiche a une vidéo et que tu notes une expérience avec une efficacité d’au moins {XP_RULES.minEfficacy}/5 (+{XP_RULES.perAcquired} points, une seule fois).
        </p>
        <Link to="/bibliotheque" className="mt-3 inline-block rounded-full border border-gold/60 px-4 py-2 text-sm font-semibold text-gold-light hover:bg-gold/10">Noter une pratique →</Link>
      </section>

      <Block kicker="Philosophie" title="La philosophie Esgrima">
        <p>Chaque entraînement compte. Esgrima valorise la <strong className="text-bone">régularité</strong> (les heures sur le tatami) et la <strong className="text-bone">curiosité technique</strong> (les techniques que tu pratiques et que tu consolides). Rien n’est retiré en cas de pause : repos, vacances ou blessure font partie d’un parcours.</p>
        <p>Il n’y a <strong className="text-bone">aucun classement entre membres</strong>. Tu progresses par rapport à toi-même.</p>
      </Block>

      <section className="card p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon statut Esgrima</p>
        <h2 className="font-display text-2xl text-bone">Les six statuts, de Contender à Champion</h2>
        <ol aria-label="Parcours martial" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {RANKS.map((s, i) => (
            <li key={s.id} aria-current={i === currentIdx ? 'step' : undefined} className={`relative flex flex-col items-center rounded-2xl border p-4 text-center ${i === currentIdx ? 'border-gold/70 bg-gold/10' : 'border-line bg-carbon/60'}`}>
              {i === currentIdx && <span className="absolute right-2 top-2 rounded-full bg-blood px-2 py-0.5 text-[10px] font-bold uppercase text-bone">Tu es ici</span>}
              <FighterMedallion status={FIGHTER_STATUSES[i]} className={`h-20 w-20 ${i > currentIdx ? 'opacity-60' : ''}`} />
              <p className="mt-2 font-display text-xl text-bone">{s.name}</p>
              <p className="font-display text-lg text-gold-light">{nf(s.minXp)} points</p>
              <p className="text-xs text-ash">Repère indicatif : {s.belt}{s.refHours ? ` · ${nf(s.refHours)} h JJB de référence` : ''}</p>
              {i > 0 && (
                <dl className="mt-2 grid w-full grid-cols-3 gap-1 text-[11px]">
                  <div><dt className="text-ash">Heures seules</dt><dd className="font-semibold text-bone">{nf(s.hoursOnly)} h</dd></div>
                  <div><dt className="text-ash">Techniques seules</dt><dd className="font-semibold text-bone">{nf(s.techniquesOnly)} techniques</dd></div>
                  <div><dt className="text-ash">Parcours mixte</dt><dd className="font-semibold text-bone">{s.mixed}</dd></div>
                </dl>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-ash">Les repères de ceinture et les heures JJB sont des références de conception propres à Esgrima, pas des normes fédérales. Les parcours mixtes sont des illustrations, pas des conditions. Esgrima ne délivre aucun grade officiel ; le professeur reste seul responsable de l’attribution des ceintures.</p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Block kicker="Points d’expérience" title="Comment gagner des points d’expérience">
          <ul className="space-y-1.5">
            <li><strong className="text-gold-light">+{XP_RULES.perHour} points</strong> par heure d’entraînement personnel renseignée dans ton Journal (1 h 30 = 15 points).</li>
            <li><strong className="text-gold-light">+{XP_RULES.perAcquired} points</strong> par technique acquise, une seule fois : fiche dans Esgrima, vidéo sur la fiche, expérience notée avec une efficacité d’au moins {XP_RULES.minEfficacy}/5.</li>
            <li><strong className="text-gold-light">+{XP_RULES.perConsolidation} points</strong> par consolidation réussie : une technique acquise, retravaillée à une autre date avec une efficacité d’au moins {XP_RULES.minEfficacy}/5.</li>
            <li><strong className="text-bone">0 point</strong> pour la création d’une technique ou l’ajout d’une vidéo.</li>
          </ul>
          <p className="rounded-2xl border border-gold/30 bg-gold/5 p-3 text-xs">Tes acquis avant le {SWITCH_LABEL} sont conservés : {nf(p.xp.historical.xp)} points ({p.xp.historical.firstPractices} première{p.xp.historical.firstPractices > 1 ? 's' : ''} pratique{p.xp.historical.firstPractices > 1 ? 's' : ''} à 20 points, {p.xp.historical.consolidations} consolidation{p.xp.historical.consolidations > 1 ? 's' : ''} à 10 points). Une de ces techniques qui devient acquise rapporte la différence (80 points), jamais deux fois.</p>
          <p>Ne rapportent aucun point : la simple consultation d’une technique, les heures collectives du club, une même technique notée plusieurs fois le même jour. Modifier une note ou dupliquer une expérience ne rapporte rien de plus. Tout est recalculé à partir de tes données : corriger une séance corrige tes points.</p>
        </Block>

        <section aria-labelledby="barrettes-titre" className="card p-4 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Passage de statut</p>
          <h2 id="barrettes-titre" className="font-display text-2xl text-bone">Statuts et barrettes</h2>
          <p className="mt-2 text-sm text-ash">Ton statut dépend <strong className="text-bone">uniquement du capital de points</strong> : heures et techniques s’additionnent, aucun quota ne bloque. Entre deux statuts, quatre barrettes jalonnent le chemin ({POINTS_PER_HOUR} points = 1 heure).</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-left text-xs">
              <thead><tr className="text-ash"><th className="py-1 pr-2 font-semibold">Statut</th>{['I', 'II', 'III', 'IV'].map((b) => <th key={b} className="py-1 pr-2 text-right font-semibold">{b}</th>)}</tr></thead>
              <tbody>
                {barretteThresholds().map(([name, steps]) => (
                  <tr key={name} className="border-t border-line text-bone"><th scope="row" className="py-1.5 pr-2 font-display text-sm">{name}</th>{steps.map((v) => <td key={v} className="py-1.5 pr-2 text-right tabular-nums">{nf(v)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section aria-labelledby="mesures-titre" className="card p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Repères</p>
        <h2 id="mesures-titre" className="font-display text-2xl text-bone">Quatre mesures à ne pas confondre</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon grade</dt><dd className="mt-1 text-xs text-ash">Ta ceinture réelle, attribuée par ton professeur. Esgrima ne la calcule pas et n’en délivre aucune.</dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon statut Esgrima</dt><dd className="mt-1 text-xs text-ash">{range(FIGHTER_STATUSES)} : ton parcours cumulé, calculé à partir de ton capital de points.</dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon niveau d’activité</dt><dd className="mt-1 text-xs text-ash">{range(INTENSITY_LEVELS)} : ton rythme actuel, en heures par semaine (moyenne récente). <Link to="/intensite" className="font-semibold text-gold-light">Mon activité sportive →</Link></dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Ma couverture technique</dt><dd className="mt-1 text-xs text-ash">{range(TECHNIQUE_LEVELS)} : le nombre de techniques explorées et évaluées. <Link to="/bagage" className="font-semibold text-gold-light">Mon arsenal technique →</Link></dd></div>
        </dl>
      </section>

      <Block kicker="Rationnel" title="Pourquoi ces volumes horaires">
        <p>Hypothèse de référence : {PRACTICE_ASSUMPTION.sessionsPerWeek} entraînements de 1 h 30 par semaine, {PRACTICE_ASSUMPTION.weeksPerYear} semaines par an, soit environ <strong className="text-bone">{nf(HOURS_PER_YEAR)} heures par an</strong>. Les seules heures mènent à Prospect en un an environ, à Prelim en un peu plus de trois ans et demi et à Champion en près de vingt ans ; chaque technique acquise (100 points, soit 10 heures) raccourcit le chemin. La difficulté augmente nettement à partir de Prelim, comme dans un vrai parcours de JJB. Avec moins de disponibilité, le chemin est simplement plus long : rien n’est perdu.</p>
      </Block>

      <Block kicker="Trois horizons" title="Statut, engagement et accomplissements">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><p className="font-display text-lg text-bone">Mon statut</p><p className="text-xs text-gold-light">Long terme</p><p className="mt-1 text-xs">Tes points d’expérience et ton statut : acquis, cumulés tout au long de ton parcours.</p></div>
          <div className="rounded-2xl border border-blood/40 bg-blood/10 p-3"><p className="font-display text-lg text-bone">Mon engagement</p><p className="text-xs text-gold-light">Court terme</p><p className="mt-1 text-xs">Ton challenge de la semaine : par défaut {GARRA_DEFAULT_GOALS.sessions} entraînements, {GARRA_DEFAULT_GOALS.newTechniques} nouvelle technique et {GARRA_DEFAULT_GOALS.consolidations} consolidation, chaque action valant {Math.round(100 / garraTotal)} %. Ajustable à ta disponibilité, mise en pause pendant une semaine de repos, remise à zéro chaque lundi.</p></div>
          <div className="rounded-2xl border border-gold/40 bg-gold/5 p-3"><p className="font-display text-lg text-bone">Mes accomplissements</p><p className="text-xs text-gold-light">Moyen terme</p><p className="mt-1 text-xs">Des distinctions qui célèbrent des réalisations concrètes. Elles ne donnent pas de points supplémentaires.</p></div>
        </div>
      </Block>

      <section className="card p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mes accomplissements</p>
        <h2 className="font-display text-2xl text-bone">Comment obtenir les distinctions</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CONQUISTAS.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line bg-carbon/60 p-3">
              <ConquistaMedallion id={c.id} name={c.name} state="unlocked" className="h-14 w-14 shrink-0" />
              <span className="min-w-0"><span className="block font-display text-lg text-bone">{c.name} <span className="text-sm font-normal text-gold-light">· {c.meaning}</span></span><span className="block text-xs text-ash">{c.condition}</span></span>
            </li>
          ))}
        </ul>
        <Link to="/conquistas" className="mt-3 inline-block text-sm font-semibold text-gold-light">Voir ma collection →</Link>
      </section>

      <Block kicker="Mes objectifs" title="Les recommandations de progression">
        <p>Esgrima lit tes données réelles et te propose au maximum trois objectifs : ceux qui te rapprochent le plus vite d’un cap — compléter ton engagement de la semaine, débloquer un accomplissement, enrichir ton jeu technique ou atteindre ton prochain statut. Chaque objectif annonce son bénéfice exact ; aucune promesse n’est faite sans calcul.</p>
      </Block>

      <p className="text-center text-xs text-ash">Esgrima accompagne ta progression martiale mais ne délivre aucun grade officiel.</p>
    </div>
  )
}
