import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { visualUrl } from '../lib/visuals'
import { FIGHTER_STATUSES } from '../lib/fighterConfig'
import Visual from '../components/Visual'
import FighterMedallion from '../components/FighterMedallion'
import { Chevron } from '../components/Icons'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const REMAINING = { hours: ['heure', 'heures'], techniques: ['technique', 'techniques'], xp: ['point', 'points'] } as const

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
  if (!p.member) return null
  const { xp, status, conquistas } = p
  const name = p.member.display_name || 'Combattant'
  const hours = xp.training.minutes / 60
  const techniques = xp.capsules.count
  const unlocked = conquistas.filter((c) => c.state === 'unlocked').length
  const nextIdx = status.next ? FIGHTER_STATUSES.findIndex((s) => s.id === status.next!.id) : FIGHTER_STATUSES.length
  const ahead = FIGHTER_STATUSES.slice(nextIdx + 1).filter((s) => s.minTechniques > 0 && techniques >= s.minTechniques)

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* 1. MON PROFIL DE COMBATTANT */}
      <section data-home="profil" aria-labelledby="profil-title" className="relative overflow-hidden rounded-3xl border border-gold/30">
        <div className="absolute inset-0" aria-hidden="true"><Visual src={visualUrl('home-hero')} alt="" className="h-full w-full" /></div>
        <div className="relative grid gap-5 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:p-9">
          <div className="flex min-w-0 items-center gap-4 sm:gap-7">
            <FighterMedallion status={status.current} className="h-28 w-28 shrink-0 drop-shadow-[0_12px_30px_rgba(0,0,0,.7)] sm:h-40 sm:w-40 2xl:h-48 2xl:w-48" />
            <div className="min-w-0">
              <p id="profil-title" className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mon profil de combattant</p>
              <p className="mt-0.5 truncate text-base text-stone-700 sm:text-lg">{name}</p>
              <h1 className="font-fight mt-0.5 break-words text-[2.25rem] text-bone sm:text-5xl 2xl:text-6xl">{status.current.name}</h1>
              <span className="brush mt-1 block h-2.5 w-28 sm:w-40" aria-hidden="true" />
              <p className="mt-2 hidden text-sm text-ash sm:block">{status.current.tagline}</p>
            </div>
          </div>
          <div className="min-w-0">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Stat id="stat-hours" value={`${nf(hours)} h`} label="Entraînement" />
              <Stat id="stat-techniques" value={nf(techniques)} label="Techniques" />
              <Stat id="stat-xp" value={nf(xp.total)} label="Points d’expérience" />
            </div>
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
        {/* 3. MA PROGRESSION */}
        <section data-home="progression" aria-labelledby="progression-title" className="carbon min-w-0 rounded-3xl border border-line p-4 sm:p-6">
          <h2 id="progression-title" className="font-fight text-4xl text-bone sm:text-5xl">Ma progression</h2>
          {status.next ? (
            <div className="mt-4 flex items-start gap-4">
              <FighterMedallion status={status.next} className="h-16 w-16 shrink-0 opacity-80 sm:h-20 sm:w-20" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stone-700">Prochain statut : <strong className="font-display text-2xl text-bone">{status.next.name}</strong></p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-carbon ring-1 ring-gold/20" role="progressbar" aria-label={`Progression vers ${status.next.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(status.progress * 100)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-blood via-gold to-gold-light transition-all duration-700" style={{ width: `${Math.max(2, status.progress * 100)}%` }} />
                </div>
                <ul className="mt-3 space-y-1.5" aria-label={`Conditions restantes pour ${status.next.name}`}>
                  {status.conditions.map((c) => (
                    <li key={c.key} className="flex items-center gap-2 text-sm">
                      <span aria-hidden="true" className={c.met ? 'text-gold' : 'text-ash'}>{c.met ? '✓' : '○'}</span>
                      {c.met
                        ? <span className="text-ash">{c.key === 'hours' ? `Seuil de ${nf(c.target)} heures atteint` : c.key === 'techniques' ? `Seuil de ${nf(c.target)} techniques atteint` : `Seuil de ${nf(c.target)} points atteint`}</span>
                        : <span className="text-bone">Encore {nf(c.remaining)} {c.remaining > 1 ? REMAINING[c.key][1] : REMAINING[c.key][0]} <span className="text-ash">· seuil {nf(c.target)}</span></span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-ash">Le statut se débloque quand les trois seuils sont atteints.</p>
              </div>
            </div>
          ) : <p className="mt-4 text-sm text-gold-light">Statut le plus élevé du Fighting Club.</p>}

          <div className="mt-4 rounded-2xl border border-line bg-panel/70 p-3">
            <p className="text-sm text-bone"><strong className="font-display text-lg">{nf(techniques)} techniques travaillées</strong> <span className="text-ash">— ce nombre compte les techniques pratiquées, il ne mesure pas leur maîtrise.</span></p>
            {ahead.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Avance sur les statuts suivants">
                {ahead.map((s) => <li key={s.id} className="rounded-full border border-gold/50 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold-light">Seuil {s.name} de {s.minTechniques} techniques déjà dépassé</li>)}
              </ul>
            )}
          </div>
          <Link to="/conquistas" className="mt-4 flex items-center justify-between gap-2 text-sm font-semibold text-gold-light">
            <span>Mes accomplissements <span className="font-normal text-ash">· {unlocked}/{conquistas.length}</span></span><Chevron className="h-4 w-4" />
          </Link>
        </section>

        {/* 4. MON JEU */}
        <section data-home="jeu" aria-labelledby="jeu-title" className="carbon flex min-w-0 flex-col rounded-3xl border border-line p-4 sm:p-6">
          <h2 id="jeu-title" className="font-fight text-4xl text-bone sm:text-5xl">Mon jeu</h2>
          <div className="mt-4 flex flex-1 flex-col justify-center rounded-2xl border border-dashed border-line p-5 text-center">
            <p className="font-display text-xl text-bone">Tes techniques favorites apparaîtront ici</p>
            <p className="mt-1 text-sm text-ash">Le choix des favorites n’est pas encore disponible. Une note donnée après une séance mesure un ressenti, pas une préférence : elle n’est pas utilisée ici.</p>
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

      <p className="pb-2 text-center text-xs tracking-[0.2em] text-ash">ESGRIMA — <span className="text-gold">Chaque entraînement compte.</span></p>
    </div>
  )
}
