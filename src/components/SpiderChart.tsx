import { SHORT_LABELS, type MainFamily } from '../lib/families'

/* ESG-0061, réintroduit par la correction UX PO du 12/12/2026 (ESG-0102 v4) : profil de combattant en radar, un axe par grande
   famille JJB, échelle sur 5, axes cliquables. Une famille non évaluée n'a pas de point et n'est jamais tracée comme zéro. */
type Axis = { family: MainFamily; value: number | null; evaluated: number; total: number }
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default function SpiderChart({ axes, selected, onSelect }: { axes: Axis[]; selected?: string | null; onSelect: (family: MainFamily) => void }) {
  const size = 320, c = size / 2, r = 104
  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / axes.length
  const at = (i: number, v: number) => [c + Math.cos(angle(i)) * r * (v / 5), c + Math.sin(angle(i)) * r * (v / 5)]
  const evaluated = axes.flatMap((a, i) => (a.value == null ? [] : [at(i, a.value).join(',')]))
  const polygon = evaluated.length >= 3 ? evaluated.join(' ') : null
  const describe = axes.map((a) => `${a.family} ${a.value == null ? 'non évaluée' : `${fr(a.value)} sur 5`}`).join(', ')
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox={`-30 -10 ${size + 60} ${size + 20}`} className="w-full overflow-visible" role="img" aria-label={`Profil de combattant par famille : ${describe}`}>
        {[1, 2, 3, 4, 5].map((v) => <polygon key={v} points={axes.map((_, i) => at(i, v).join(',')).join(' ')}
          fill="none" stroke="currentColor" className={v === 4 ? 'text-gold/40' : 'text-line'} strokeWidth={v === 4 ? 1.2 : 0.8} />)}
        {axes.map((_, i) => { const [x, y] = at(i, 5); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" className="text-line" strokeWidth={0.8} /> })}
        {polygon && <polygon data-shape points={polygon} className="fill-gold/25 stroke-gold" strokeWidth={2} />}
        {axes.map((a, i) => a.value != null && <circle key={a.family} data-axis={a.family} cx={at(i, a.value)[0]} cy={at(i, a.value)[1]} r={3.5} className="fill-gold" />)}
        {axes.map((a, i) => {
          const [x, y] = at(i, 6.1)
          const pressed = selected === a.family
          const anchor = Math.abs(x - c) < 8 ? 'middle' : x > c ? 'start' : 'end'
          return (
            <g key={a.family} role="button" tabIndex={0} aria-pressed={pressed} className="cursor-pointer focus:outline-none"
              aria-label={`${a.family} · ${a.value == null ? 'non évaluée' : `${fr(a.value)} sur 5`}`}
              onClick={() => onSelect(a.family)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(a.family) } }}>
              <rect x={anchor === 'middle' ? x - 48 : anchor === 'start' ? x - 6 : x - 90} y={y - 22} width={anchor === 'middle' ? 96 : 96} height={38} rx={8}
                fill="transparent" pointerEvents="all" className={pressed ? 'stroke-gold/60' : 'stroke-transparent'} />
              <text x={x} y={y - 6} textAnchor={anchor} className={`text-[12px] font-semibold ${pressed ? 'fill-gold-light' : 'fill-bone'}`}>{SHORT_LABELS[a.family]}</text>
              <text x={x} y={y + 9} textAnchor={anchor} className={`text-[11px] ${a.value == null ? 'fill-ash' : 'fill-gold-light'}`}>{a.value == null ? '—' : `${fr(a.value)}/5`}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
