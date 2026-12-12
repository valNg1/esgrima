import { BELT_COLORS, FAIXA } from '../lib/matrix'
import { SHORT_LABELS } from '../lib/families'
import { FAMILY_THRESHOLD, RTBB_MILESTONES, formatPercent, formatRtbb, type RtbbResult } from '../lib/roadToBlackBelt'

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const monthLabel = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
const VERB = { a_evaluer: 'à évaluer', a_completer: 'note à compléter', a_consolider: 'à consolider' } as const

export default function RoadToBlackBelt({ result, snapshots }: { result: RtbbResult; snapshots: { month: string; score: number }[] }) {
  const reached = RTBB_MILESTONES.filter((m) => m.at === 0 || (m.at <= result.validatedUpTo))
  const current = result.currentStage
  const o = result.objective
  return (
    <section data-home="rtbb" aria-labelledby="rtbb-title" className="carbon min-w-0 rounded-3xl border border-gold/40 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="rtbb-title" className="font-fight text-4xl text-bone sm:text-5xl">Road to Black Belt</h2>
        <p className="font-fight text-4xl leading-none text-gold-light sm:text-5xl" aria-label={`Score ${formatRtbb(result.score)} sur 100`}>{formatRtbb(result.score)}<span className="text-xl text-ash"> / 100</span></p>
      </div>

      <div className="mt-5 px-2">
        <div role="progressbar" aria-label="Progression vers la ceinture noire" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(result.score * 10) / 10}
          className="relative h-3 rounded-full bg-line">
          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-gold/70 to-gold-light" style={{ width: `${result.score}%` }} />
          {RTBB_MILESTONES.map((m) => (
            <span key={m.belt} aria-hidden="true" data-validated={m.at > 0 && reached.includes(m) ? true : undefined}
              className={`absolute top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[10px] font-bold text-carbon shadow ${m.at > 0 && reached.includes(m) ? 'border-gold-light ring-2 ring-gold-light' : 'border-carbon opacity-60'}`}
              style={{ left: `${m.at}%`, background: BELT_COLORS[m.belt] }}>{m.at > 0 && reached.includes(m) ? '✓' : null}</span>
          ))}
        </div>
        <ol aria-label="Paliers" className="relative mt-3 h-9 text-[10px] text-ash sm:text-xs">
          {RTBB_MILESTONES.map((m) => (
            <li key={m.belt} className="absolute -translate-x-1/2 text-center" style={{ left: `${m.at}%` }}>
              <span className={reached.includes(m) ? 'font-semibold text-bone' : ''}>{FAIXA[m.belt].replace('Faixa ', '')}</span><br />{m.at}
              {reached.includes(m) && m.at > 0 && <span className="sr-only"> · palier validé</span>}
            </li>
          ))}
        </ol>
        <p className="mt-1 text-[11px] text-ash">Barre dorée : score acquis sur tous les grades · ✓ : palier validé (80 % du grade, 50 % par famille, paliers précédents validés){result.validatedUpTo === 0 ? ' — aucun palier validé pour l’instant' : ''}.</p>
      </div>

      <details className="mt-1 text-sm">
        <summary className="cursor-pointer font-semibold text-gold-light">Voir le détail</summary>
        <p className="mt-2 text-xs text-ash">Paliers pédagogiques ESGRIMA : ce score ne constitue pas une certification officielle de grade et ne modifie pas ton grade déclaré.</p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-bone">Prochain palier à valider</h3>
            {current ? <p className="text-sm text-ash">{current.computable
              ? <>Techniques {FAIXA[current.belt]} : capital {formatPercent(current.global)} (seuil 80 %){current.weakest ? <>, famille la plus faible {SHORT_LABELS[current.weakest.family]} {formatPercent(current.weakest.capital)} (seuil 50 %)</> : null}.</>
              : <>Techniques {FAIXA[current.belt]} : palier non calculable, le référentiel ne contient pas encore de technique de ce grade.</>}</p>
              : <p className="text-sm text-gold-light">Tous les paliers pédagogiques sont acquis.</p>}
            {current?.computable && current.families.some((f) => f.capital < FAMILY_THRESHOLD) && <p className="mt-1 text-sm text-ash">
              Familles sous 50 % qui bloquent le franchissement : {current.families.filter((f) => f.capital < FAMILY_THRESHOLD).map((f) => `${SHORT_LABELS[f.family]} ${formatPercent(f.capital)}`).join(' · ')}.</p>}
            <h3 className="mt-3 font-semibold text-bone">Prochain objectif technique</h3>
            {o ? <>
              <p className="text-sm text-ash">{o.kind === 'famille'
                ? `${SHORT_LABELS[o.family]} (${FAIXA[o.belt]}) : ${formatPercent(o.capital)} → 50 %`
                : `${FAIXA[o.belt]} : capital global vers 80 %, en commençant par ${SHORT_LABELS[o.family]} (${formatPercent(o.capital)})`}</p>
              <ul aria-label="Techniques de l’objectif" className="mt-1 space-y-0.5 text-sm">
                {o.techniques.map((t) => <li key={t.referenceId} className="text-bone">{t.name} <span className="text-ash">· {VERB[t.state]}</span></li>)}
              </ul></> : <p className="text-sm text-ash">{current ? 'Aucun objectif calculable pour ce palier.' : 'Continue d’entretenir ton arsenal.'}</p>}
          </div>
          <div>
            <h3 className="font-semibold text-bone">Évolution mensuelle</h3>
            {snapshots.length ? <ol aria-label="Évolution mensuelle" className="mt-1 space-y-1 text-sm">
              {snapshots.map((s) => (
                <li key={s.month} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-ash">{monthLabel(s.month)}</span>
                  <span className="h-2 flex-1 rounded-full bg-line"><span className="block h-2 rounded-full bg-gold/70" style={{ width: `${s.score}%` }} /></span>
                  <span className="w-12 text-right text-bone">{formatRtbb(s.score)}</span>
                </li>))}
            </ol> : <p className="text-sm text-ash">Ton premier relevé mensuel s’enregistre maintenant.</p>}
            <p className="mt-1 text-[11px] text-ash">Relevés réels depuis décembre 2026 : aucun historique antérieur n’est reconstitué.</p>
            {result.limits.map((l) => <p key={l} className="mt-2 text-[11px] text-ash">Limite : {l}</p>)}
          </div>
        </div>
      </details>
    </section>
  )
}
