import { useId, type ReactNode } from 'react'
import type { ConquistaId } from '../lib/fighterConfig'
import type { ConquistaState } from '../lib/conquistas'

/* Médaillons Conquistas : insignes octogonaux originaux (SVG, aucune ressource externe).
   Noir, or, rouge ; états verrouillé / en cours (arc de progression) / débloqué. */

const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const GLYPHS: Record<ConquistaId, ReactNode> = {
  'casca-grossa': <><path {...L} d="M36 70 Q36 40 60 38 Q84 40 84 70 Z" /><path {...L} strokeWidth={3} d="M60 38 V70 M44 52 L60 60 L76 52 M40 64 H80" /><path {...L} d="M32 74 H88" /></>,
  'cem-horas': <><path {...L} d="M44 34 H76 M44 86 H76 M47 34 Q47 52 60 60 Q73 52 73 34 M47 86 Q47 68 60 60 Q73 68 73 86" /><path fill="currentColor" d="M52 80 Q60 70 68 80 Z" /></>,
  arsenal: <><path {...L} d="M60 30 V78 M42 36 L54 80 M78 36 L66 80" /><path {...L} strokeWidth={3} d="M52 82 H68 M60 78 V90" /></>,
  especialista: <><circle {...L} cx="60" cy="60" r="24" /><circle {...L} cx="60" cy="60" r="13" /><circle cx="60" cy="60" r="4.5" fill="currentColor" /><path {...L} strokeWidth={3} d="M82 38 L64 56 M82 38 V46 M82 38 H74" /></>,
  'a-volta': <><path {...L} d="M80 52 A22 22 0 1 0 82 66" /><path fill="currentColor" d="M86 40 L86 58 L70 52 Z" /></>,
  centuriao: <><text x="60" y="76" textAnchor="middle" fontSize="44" fontWeight="800" fill="currentColor" fontFamily="Barlow Condensed, sans-serif">C</text><path {...L} strokeWidth={3} d="M34 74 Q30 56 40 42 M86 74 Q90 56 80 42" /><path fill="currentColor" d="M33 62 l-5 -3 5 -2 Z M36 52 l-5 -3 5 -2 Z M87 62 l5 -3 -5 -2 Z M84 52 l5 -3 -5 -2 Z" /></>,
}

const OCTAGON = 'M42 6 H78 L114 42 V78 L78 114 H42 L6 78 V42 Z'

export default function ConquistaMedallion({ id, name, state, progress = 0, className = 'h-20 w-20' }: { id: ConquistaId; name: string; state: ConquistaState; progress?: number; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const unlocked = state === 'unlocked'
  const label = `Médaillon ${name} — ${unlocked ? 'débloqué' : state === 'progress' ? `en cours, ${Math.round(progress * 100)} %` : 'verrouillé'}`
  const r = 50
  const circ = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={label} className={className} data-state={state}>
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6C988" /><stop offset=".55" stopColor="#C9A15B" /><stop offset="1" stopColor="#7A5E2C" />
        </linearGradient>
        <radialGradient id={`b${uid}`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor={unlocked ? '#3A2A16' : '#211D19'} /><stop offset="1" stopColor="#0B0A09" />
        </radialGradient>
      </defs>
      {unlocked && <circle cx="60" cy="60" r="58" fill="#B3261E" opacity=".18" />}
      <path d={OCTAGON} fill={`url(#b${uid})`} stroke={unlocked ? `url(#g${uid})` : '#3A352F'} strokeWidth="3" />
      <path d={OCTAGON} transform="translate(60 60) scale(.86) translate(-60 -60)" fill="none" stroke={unlocked ? '#B3261E' : '#2A2622'} strokeWidth="2" />
      {state === 'progress' && (
        <circle cx="60" cy="60" r={r} fill="none" stroke="#C9A15B" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${circ * Math.max(0.03, progress)} ${circ}`} transform="rotate(-90 60 60)" opacity=".9" />
      )}
      <g style={{ color: unlocked ? '#E6C988' : state === 'progress' ? '#8C7A5C' : '#4A443C' }}>{GLYPHS[id]}</g>
      {state === 'locked' && <g transform="translate(78 80)"><rect x="0" y="6" width="16" height="12" rx="2" fill="#4A443C" /><path d="M3 6 V3 a5 5 0 0 1 10 0 V6" fill="none" stroke="#4A443C" strokeWidth="2.5" /></g>}
    </svg>
  )
}
