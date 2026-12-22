import { SHORT_LABELS, type MainFamily } from '../lib/families'
import { RADAR_TARGET } from '../lib/radarProfile'

/* ESG-0061, réintroduit par la correction UX PO du 12/12/2026 (ESG-0102 v4) : profil de combattant en radar, un axe par grande
   famille JJB, échelle sur 5, axes cliquables. Une famille non évaluée n'a pas de point et n'est jamais tracée comme zéro.
   Arbitrage UAT PO du 12/12 (ESG-0102 v5) : seconde courbe blanche en pointillés = cible pédagogique ESGRIMA (non officielle). */
type Axis = { family: MainFamily; value: number | null; evaluated: number; total: number }
/* Retour PO du 22/12/2026 : 9e axe transversal (Relâchement), hors familles techniques, avec sa propre cible et sa propre action. */
export type ExtraAxis = { label: string; short: string; value: number | null; target: number; onSelect: () => void }
type Item = { key: string; label: string; short: string; value: number | null; target: number; select: () => void }
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default function SpiderChart({ axes: families, extra, selected, onSelect }: { axes: Axis[]; extra?: ExtraAxis; selected?: string | null; onSelect: (family: MainFamily) => void }) {
  const axes: Item[] = [
    ...families.map((a) => ({ key: a.family, label: a.family, short: SHORT_LABELS[a.family], value: a.value, target: RADAR_TARGET[a.family], select: () => onSelect(a.family) })),
    ...(extra ? [{ key: extra.label, label: extra.label, short: extra.short, value: extra.value, target: extra.target, select: extra.onSelect }] : []),
  ]
  const size = 320, c = size / 2, r = 104
  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / axes.length
  const at = (i: number, v: number) => [c + Math.cos(angle(i)) * r * (v / 5), c + Math.sin(angle(i)) * r * (v / 5)]
  const evaluated = axes.flatMap((a, i) => (a.value == null ? [] : [at(i, a.value).join(',')]))
  const polygon = evaluated.length >= 3 ? evaluated.join(' ') : null
  const describe = axes.map((a) => `${a.label} ${a.value == null ? 'non évaluée' : `${fr(a.value)} sur 5`}`).join(', ')
  const targetPoints = axes.map((a, i) => at(i, a.target).join(',')).join(' ')
  const targetText = axes.map((a) => `${a.label} ${fr(a.target)} sur 5`).join(', ')
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox={`-30 -10 ${size + 60} ${size + 20}`} className="w-full overflow-visible" role="img" aria-label={`Profil de combattant par famille : ${describe}. Cible pédagogique ESGRIMA : ${targetText}`}>
        {[1, 2, 3, 4, 5].map((v) => <polygon key={v} points={axes.map((_, i) => at(i, v).join(',')).join(' ')}
          fill="none" stroke="currentColor" className={v === 4 ? 'text-gold/40' : 'text-line'} strokeWidth={v === 4 ? 1.2 : 0.8} />)}
        {axes.map((_, i) => { const [x, y] = at(i, 5); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" className="text-line" strokeWidth={0.8} /> })}
        {polygon && <polygon data-shape points={polygon} className="fill-gold/25 stroke-gold" strokeWidth={2} />}
        <polygon data-target points={targetPoints} fill="none" stroke="#f5f1e8" strokeOpacity={0.85} strokeWidth={1.5} strokeDasharray="5 4" />
        {axes.map((a, i) => a.value != null && <circle key={a.key} data-axis={a.key} cx={at(i, a.value)[0]} cy={at(i, a.value)[1]} r={3.5} className="fill-gold" />)}
        {axes.map((a, i) => {
          const [x, y] = at(i, 6.1)
          const pressed = selected === a.key
          const anchor = Math.abs(x - c) < 8 ? 'middle' : x > c ? 'start' : 'end'
          return (
            <g key={a.key} role="button" tabIndex={0} aria-pressed={pressed} className="cursor-pointer focus:outline-none"
              aria-label={`${a.label} · ${a.value == null ? 'non évaluée' : `${fr(a.value)} sur 5`}`}
              onClick={a.select} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); a.select() } }}>
              <rect x={anchor === 'middle' ? x - 48 : anchor === 'start' ? x - 6 : x - 90} y={y - 22} width={anchor === 'middle' ? 96 : 96} height={38} rx={8}
                fill="transparent" pointerEvents="all" className={pressed ? 'stroke-gold/60' : 'stroke-transparent'} />
              <text x={x} y={y - 6} textAnchor={anchor} className={`text-[12px] font-semibold ${pressed ? 'fill-gold-light' : 'fill-bone'}`}>{a.short}</text>
              <text x={x} y={y + 9} textAnchor={anchor} className={`text-[11px] ${a.value == null ? 'fill-ash' : 'fill-gold-light'}`}>{a.value == null ? '—' : `${fr(a.value)}/5`}</text>
            </g>
          )
        })}
      </svg>
      <p className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-ash">
        <span><i className="mr-1 inline-block h-0.5 w-4 bg-gold align-middle" />Mon profil</span>
        <span><i className="mr-1 inline-block w-4 border-t-2 border-dashed border-bone align-middle" />Cible pédagogique ESGRIMA, non officielle</span>
      </p>
    </div>
  )
}
