import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { CONQUISTAS, FIGHTER_STATUSES, GARRA_DEFAULT_GOALS, HOURS_PER_YEAR, PRACTICE_ASSUMPTION, XP_RULES } from '../lib/fighterConfig'
import { libraryGaps } from '../lib/fighterXp'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS } from '../lib/personas'
import FighterMedallion from '../components/FighterMedallion'
import ConquistaMedallion from '../components/ConquistaMedallion'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const joinFr = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} et ${a.at(-1)}` : a[0] ?? '')

function Block({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <section className="card p-4 sm:p-6">
      {kicker && <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">{kicker}</p>}
      <h2 className="font-display text-2xl text-bone">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </section>
  )
}

export default function ProgressionPage() {
  const p = useProgression()
  if (!p.member) return null
  const currentIdx = FIGHTER_STATUSES.findIndex((s) => s.id === p.status.current.id)
  const gaps = libraryGaps(p.library.length)
  const garraTotal = GARRA_DEFAULT_GOALS.sessions + GARRA_DEFAULT_GOALS.newTechniques + GARRA_DEFAULT_GOALS.consolidations
  const unit = (k: string) => (k === 'hours' ? ' h' : '')
  const practiced = p.xp.capsules.count
  const range = (l: { name: string }[]) => `${l[0].name} → ${l.at(-1)!.name}`

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="carbon rounded-3xl border border-gold/30 p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">ESGRIMA — Chaque entraînement compte</p>
        <h1 className="font-fight mt-1 text-4xl text-bone sm:text-6xl">Comprendre ma progression</h1>
        <p className="mt-2 max-w-3xl text-sm text-ash">Ton parcours martial se construit séance après séance. Voici, simplement, comment ESGRIMA le mesure — et ce qu’il ne prétend pas mesurer.</p>
      </header>

      {/* ESG-0039 : situation personnelle en tête de page, calculée par le moteur existant. */}
      <section aria-labelledby="ou-titre" className="card border-gold/40 p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Ma situation aujourd’hui</p>
        <h2 id="ou-titre" className="font-display text-2xl text-bone">Où j’en suis</h2>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <FighterMedallion status={p.status.current} className="h-16 w-16 shrink-0" />
          <div>
            <p className="font-display text-3xl leading-none text-bone">{p.status.current.name}</p>
            <p className="mt-1 text-sm text-ash">{p.status.next ? `Prochain statut : ${p.status.next.name} — les trois conditions doivent être réunies.` : 'Tu as atteint le statut le plus élevé.'}</p>
          </div>
        </div>
        {p.status.next && (
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {p.status.conditions.map((c) => (
              <li key={c.key} className="rounded-2xl border border-line bg-carbon/60 p-3">
                <p className="text-xs text-ash">{c.label}</p>
                <p className="font-display text-xl text-bone">{nf(c.value)}{unit(c.key)} / {nf(c.target)}{unit(c.key)}</p>
                <div role="progressbar" aria-label={c.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, c.value / c.target) * 100)} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${c.met ? 'bg-emerald-500' : 'bg-gold'}`} style={{ width: `${Math.min(100, (c.value / c.target) * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs text-ash">{c.met ? 'Condition remplie' : `Encore ${nf(c.remaining)}${unit(c.key)}`}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-ash">
          Tu as <strong className="text-bone">{p.library.length} techniques dans ta bibliothèque</strong> et <strong className="text-bone">{practiced} technique{practiced > 1 ? 's' : ''} pratiquée{practiced > 1 ? 's' : ''}</strong>.
          Une date d’apprentissage ne suffit pas : une technique compte comme pratiquée quand tu notes une pratique sur sa fiche (+{XP_RULES.perCapsule} points la première fois).
        </p>
        <Link to="/bibliotheque" className="mt-3 inline-block rounded-full border border-gold/60 px-4 py-2 text-sm font-semibold text-gold-light hover:bg-gold/10">Noter une pratique →</Link>
      </section>

      <Block kicker="Philosophie" title="La philosophie ESGRIMA">
        <p>Chaque entraînement compte. ESGRIMA valorise la <strong className="text-bone">régularité</strong> (les heures sur le tatami) et la <strong className="text-bone">curiosité technique</strong> (les techniques que tu pratiques et que tu consolides). Rien n’est retiré en cas de pause : repos, vacances ou blessure font partie d’un parcours.</p>
        <p>Il n’y a <strong className="text-bone">aucun classement entre membres</strong>. Tu progresses par rapport à toi-même.</p>
      </Block>

      <section className="card p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon statut ESGRIMA</p>
        <h2 className="font-display text-2xl text-bone">Les six statuts, de Rookie à Mastermind</h2>
        <ol aria-label="Parcours martial" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {FIGHTER_STATUSES.map((s, i) => (
            <li key={s.id} aria-current={i === currentIdx ? 'step' : undefined} className={`relative flex flex-col items-center rounded-2xl border p-4 text-center ${i === currentIdx ? 'border-gold/70 bg-gold/10' : 'border-line bg-carbon/60'}`}>
              {i === currentIdx && <span className="absolute right-2 top-2 rounded-full bg-blood px-2 py-0.5 text-[10px] font-bold uppercase text-bone">Tu es ici</span>}
              <FighterMedallion status={s} className={`h-20 w-20 ${i > currentIdx ? 'opacity-60' : ''}`} />
              <p className="mt-2 font-display text-xl text-bone">{s.name}</p>
              <p className="text-xs text-gold-light">Repère : {s.belt}</p>
              <dl className="mt-2 grid w-full grid-cols-3 gap-1 text-[11px]">
                <div><dt className="text-ash">Heures</dt><dd className="font-semibold text-bone">{nf(s.minHours)} h</dd></div>
                <div><dt className="text-ash">Techniques</dt><dd className="font-semibold text-bone">{s.minTechniques} techniques</dd></div>
                <div><dt className="text-ash">Points</dt><dd className="font-semibold text-bone">{nf(s.minXp)} pts</dd></div>
              </dl>
              <p className="mt-2 text-[11px] text-ash">≈ {s.minHours ? `${nf(Math.round((s.minHours / HOURS_PER_YEAR) * 10) / 10)} an${s.minHours / HOURS_PER_YEAR >= 2 ? 's' : ''} de pratique régulière` : 'premier jour'}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-ash">Les repères de ceinture sont pédagogiques et propres à ESGRIMA : ils ne constituent aucune équivalence officielle. ESGRIMA ne délivre aucun grade officiel ; le professeur reste seul responsable de l’attribution des ceintures.</p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Block kicker="Points d’expérience" title="Comment gagner des points d’expérience">
          <ul className="space-y-1.5">
            <li><strong className="text-gold-light">+{XP_RULES.perHour} points</strong> par heure d’entraînement personnel renseignée dans ton Journal (1 h 30 = 15 points).</li>
            <li><strong className="text-gold-light">+{XP_RULES.perCapsule} points</strong> la première fois que tu pratiques une technique et que tu notes ton expérience.</li>
            <li><strong className="text-gold-light">+{XP_RULES.perConsolidation} points</strong> pour chaque nouvelle date de pratique d’une technique déjà pratiquée (consolidation).</li>
          </ul>
          <p>Ne rapportent aucun point : la simple consultation d’une technique, les heures collectives du club, une même technique notée plusieurs fois le même jour. Tout est recalculé à partir de tes données : corriger une séance corrige tes points.</p>
        </Block>

        <Block kicker="Passage de statut" title="Les conditions de passage">
          <p>Chaque statut exige <strong className="text-bone">trois conditions réunies</strong> : un volume d’heures, un nombre de techniques distinctes pratiquées et un total de points d’expérience. Consolider sans cesse les mêmes techniques ne remplace jamais la découverte de nouvelles techniques.</p>
          <p>Ta situation sur ces trois conditions est affichée en tête de page, dans « Où j’en suis ».</p>
        </Block>
      </div>

      <section aria-labelledby="mesures-titre" className="card p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Repères</p>
        <h2 id="mesures-titre" className="font-display text-2xl text-bone">Quatre mesures à ne pas confondre</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon grade</dt><dd className="mt-1 text-xs text-ash">Ta ceinture réelle, attribuée par ton professeur. ESGRIMA ne la calcule pas et n’en délivre aucune.</dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon statut ESGRIMA</dt><dd className="mt-1 text-xs text-ash">{range(FIGHTER_STATUSES)} : ton parcours cumulé (heures, techniques pratiquées, points d’expérience). Il ne baisse jamais.</dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Mon niveau d’activité</dt><dd className="mt-1 text-xs text-ash">{range(INTENSITY_LEVELS)} : ton rythme actuel, en heures par semaine (moyenne récente). <Link to="/intensite" className="font-semibold text-gold-light">Mon activité sportive →</Link></dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="font-display text-lg text-bone">Ma couverture technique</dt><dd className="mt-1 text-xs text-ash">{range(TECHNIQUE_LEVELS)} : le nombre de techniques explorées et évaluées. <Link to="/bagage" className="font-semibold text-gold-light">Mon arsenal technique →</Link></dd></div>
        </dl>
      </section>

      <Block kicker="Rationnel" title="Pourquoi ces volumes horaires">
        <p>Hypothèse de référence : {PRACTICE_ASSUMPTION.sessionsPerWeek} entraînements de 1 h 30 par semaine, {PRACTICE_ASSUMPTION.weeksPerYear} semaines par an, soit environ <strong className="text-bone">{nf(HOURS_PER_YEAR)} heures par an</strong>. À ce rythme, Practitioner arrive après environ six mois, Fighter après un peu plus de deux ans, et Mastermind après une douzaine d’années — la temporalité réelle d’un parcours de JJB. Avec moins de disponibilité, le chemin est simplement plus long : rien n’est perdu.</p>
        <p>La bibliothèque compte aujourd’hui <strong className="text-bone">{p.library.length} techniques disponibles</strong>.{gaps.length ? ` Les statuts ${joinFr(gaps.map((g) => g.status))} exigent davantage de techniques distinctes : ils deviendront atteignables à mesure que de nouvelles techniques seront publiées. Les exigences ne sont pas réduites.` : ' Elle permet d’atteindre tous les statuts.'}</p>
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
        <p>ESGRIMA lit tes données réelles et te propose au maximum trois objectifs : ceux qui te rapprochent le plus vite d’un cap — compléter ton engagement de la semaine, débloquer un accomplissement, enrichir ton jeu technique ou atteindre ton prochain statut. Chaque objectif annonce son bénéfice exact ; aucune promesse n’est faite sans calcul.</p>
      </Block>

      <p className="text-center text-xs text-ash">ESGRIMA accompagne ta progression martiale mais ne délivre aucun grade officiel.</p>
    </div>
  )
}
