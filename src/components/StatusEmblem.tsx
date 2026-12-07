import { useId, type ReactNode } from 'react'

type Ids = { plate: string; steel: string; fire: string; gild: string }
import type { FighterStatus } from '../lib/fighterConfig'

/*
 * Sprint 2 (DEC-UX2-07) : six emblèmes Fighting Club originaux, dessinés pour ESGRIMA (SVG locaux, aucune image tierce).
 * Ce sont des statuts ESGRIMA, pas des grades officiels de JJB : aucune ceinture n'est représentée.
 */
type Motif = 'epees' | 'bouclier' | 'flamme' | 'crane' | 'bouclier-renforce' | 'couronne'

const MOTIF: Record<string, Motif> = { contender: 'epees', prospect: 'bouclier', prelim: 'flamme', maincard: 'crane', topcontender: 'bouclier-renforce', champion: 'couronne' }
const ACCENT: Record<Motif, string> = { epees: '#8C8579', bouclier: '#B07A45', flamme: '#D9531E', crane: '#B3261E', 'bouclier-renforce': '#C9A15B', couronne: '#E6C988' }

function Swords({ g }: { g: Ids }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[-1, 1].map((d) => (
        <g key={d} transform={`rotate(${d * 40} 60 62)`}>
          <path d="M60 24 L64 30 L64 78 L56 78 L56 30 Z" fill={`url(#${g.steel})`} stroke="#0E0D0B" strokeWidth="1.5" />
          <rect x="47" y="78" width="26" height="6" rx="2" fill="currentColor" />
          <rect x="57" y="84" width="6" height="12" rx="2" fill="#3A2A1C" />
          <circle cx="60" cy="99" r="4" fill="currentColor" />
        </g>
      ))}
    </g>
  )
}

function ShieldShape({ g, d = 'M60 24 L88 34 L86 66 C84 82 72 92 60 98 C48 92 36 82 34 66 L32 34 Z' }: { g: Ids; d?: string }) {
  return <path d={d} fill={`url(#${g.plate})`} stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
}

function Shield({ g }: { g: Ids }) {
  return (
    <g>
      <ShieldShape g={g} />
      <path d="M60 32 L60 90" stroke="currentColor" strokeWidth="3" opacity=".7" />
      <path d="M40 52 L80 52" stroke="currentColor" strokeWidth="3" opacity=".7" />
    </g>
  )
}

function Flame({ g }: { g: Ids }) {
  return (
    <g>
      <path d="M60 22 C66 38 82 46 80 70 C79 86 70 96 60 98 C50 96 41 86 40 70 C39 56 48 50 50 38 C55 46 54 52 58 56 C62 46 60 34 60 22 Z" fill={`url(#${g.fire})`} stroke="#0E0D0B" strokeWidth="2" strokeLinejoin="round" />
      <path d="M60 58 C64 66 70 70 69 80 C68 88 64 92 60 92 C56 92 52 88 51 80 C51 74 55 70 56 64 C58 68 59 70 60 72 Z" fill="#FFDF00" opacity=".9" />
    </g>
  )
}

function Skull(_: { g: Ids }) {
  void _
  return (
    <g>
      <path d="M60 26 C80 26 90 40 89 56 C88 66 84 70 80 73 L79 84 L41 84 L40 73 C36 70 32 66 31 56 C30 40 40 26 60 26 Z" fill="#EDE6D6" stroke="#0E0D0B" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M44 54 C44 48 52 46 55 52 C57 58 52 64 47 62 C45 61 44 58 44 54 Z" fill="#0E0D0B" />
      <path d="M76 54 C76 48 68 46 65 52 C63 58 68 64 73 62 C75 61 76 58 76 54 Z" fill="#0E0D0B" />
      <path d="M60 62 L56 71 L64 71 Z" fill="#0E0D0B" />
      {[47, 54, 61, 68].map((x) => <rect key={x} x={x} y="76" width="4" height="8" fill="#0E0D0B" />)}
      <path d="M33 38 C42 30 50 34 60 30 C70 34 78 30 87 38" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 92 L90 92" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

function ReinforcedShield({ g }: { g: Ids }) {
  return (
    <g>
      <ShieldShape g={g} d="M60 18 L94 30 L92 66 C90 84 76 96 60 102 C44 96 30 84 28 66 L26 30 Z" />
      <path d="M60 30 L84 38 L82 64 C80 78 70 86 60 90 C50 86 40 78 38 64 L36 38 Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      {[[34, 36], [86, 36], [36, 66], [84, 66], [60, 96]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="currentColor" />)}
      <path d="M48 54 L60 46 L72 54 L72 66 L60 74 L48 66 Z" fill="currentColor" opacity=".85" />
    </g>
  )
}

function Crown({ g }: { g: Ids }) {
  return (
    <g>
      <path d="M28 82 L32 40 L46 60 L60 30 L74 60 L88 40 L92 82 Z" fill={`url(#${g.gild})`} stroke="#0E0D0B" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="26" y="82" width="68" height="12" rx="3" fill="currentColor" stroke="#0E0D0B" strokeWidth="2" />
      {[[32, 38], [60, 27], [88, 38]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#B3261E" stroke="#0E0D0B" strokeWidth="1.5" />)}
      <circle cx="60" cy="88" r="3.5" fill="#009C3B" />
      <circle cx="46" cy="88" r="2.5" fill="#FFDF00" />
      <circle cx="74" cy="88" r="2.5" fill="#FFDF00" />
    </g>
  )
}

const DRAW: Record<Motif, (p: { g: Ids }) => ReactNode> = { epees: Swords, bouclier: Shield, flamme: Flame, crane: Skull, 'bouclier-renforce': ReinforcedShield, couronne: Crown }

export default function StatusEmblem({ status, className = 'h-28 w-28', muted = false }: { status: FighterStatus; className?: string; muted?: boolean }) {
  const motif = MOTIF[status.id] ?? 'epees'
  const uid = useId().replace(/:/g, '')
  const accent = ACCENT[motif]
  const Motif = DRAW[motif]
  const ids = { plate: `plate-${uid}`, steel: `steel-${uid}`, fire: `fire-${uid}`, gild: `gild-${uid}`, ring: `ring-${uid}` }
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Emblème ${status.name}`} data-emblem={motif} className={`${className} ${muted ? 'opacity-35 grayscale' : ''}`} style={{ color: accent }}>
      <defs>
        <radialGradient id={ids.plate} cx="50%" cy="35%" r="75%"><stop offset="0" stopColor="#2A2520" /><stop offset="1" stopColor="#0E0D0B" /></radialGradient>
        <linearGradient id={ids.steel} x1="0" x2="1"><stop offset="0" stopColor="#F4EFE4" /><stop offset=".5" stopColor="#B9B2A4" /><stop offset="1" stopColor="#6E675C" /></linearGradient>
        <linearGradient id={ids.fire} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#B3261E" /><stop offset=".6" stopColor="#E8641E" /><stop offset="1" stopColor="#F2B33D" /></linearGradient>
        <linearGradient id={ids.gild} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F4DE9F" /><stop offset=".55" stopColor="#C9A15B" /><stop offset="1" stopColor="#8A6A33" /></linearGradient>
        <linearGradient id={ids.ring} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E6C988" /><stop offset=".5" stopColor={accent} /><stop offset="1" stopColor="#5C4520" /></linearGradient>
      </defs>
      {/* Plaque octogonale brute, liseré doré, rayures de pinceau : socle commun aux six statuts. */}
      <path d="M38 4 L82 4 L116 38 L116 82 L82 116 L38 116 L4 82 L4 38 Z" fill="#0E0D0B" stroke={`url(#${ids.ring})`} strokeWidth="5" strokeLinejoin="round" />
      <path d="M41 11 L79 11 L109 41 L109 79 L79 109 L41 109 L11 79 L11 41 Z" fill="#171512" stroke="#3A332A" strokeWidth="1.5" />
      <path d="M18 100 L102 20" stroke={accent} strokeWidth="10" strokeLinecap="round" opacity=".12" />
      <Motif g={ids} />
    </svg>
  )
}
