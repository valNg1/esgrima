import { useId, type ReactNode } from 'react'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS, type PersonaLevel, type PersonaTone } from '../lib/personas'

/* Avatars Esgrima : médaillons originaux dessinés en SVG (aucune ressource externe, aucun droit tiers).
   Univers Fight Club : carbone, or patiné, touche vert/jaune brésilienne. Le cadre s'enrichit avec le rang. */

const TONES: Record<PersonaTone, string> = {
  ember: '#C2562E', bronze: '#B07A45', gold: '#C9A15B', crimson: '#B3261E', laurel: '#E6C988',
  jade: '#2F9E6B', steel: '#8FA3B0', sapphire: '#4A78C0', onyx: '#A39A8C', royal: '#E6C988',
}
const BR_GREEN = '#1E9E5A'
const BR_YELLOW = '#F2C230'

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const GLYPHS: Record<string, ReactNode> = {
  // Intensité
  rookie: <><path {...S} d="M42 66 L60 52 L78 66" /><path {...S} strokeWidth={4} d="M46 78 H74" /></>,
  practitioner: <><path {...S} d="M42 60 L60 46 L78 60" /><path {...S} d="M42 76 L60 62 L78 76" /></>,
  fighter: <path fill="currentColor" d="M66 32 L44 64 H58 L52 90 L78 54 H63 Z" />,
  warrior: <><path {...S} strokeWidth={4.5} d="M40 82 L80 38 M80 82 L40 38" /><path {...S} strokeWidth={4} d="M45 68 L54 77 M75 68 L66 77" /><circle cx="39" cy="83" r="3.5" fill="currentColor" /><circle cx="81" cy="83" r="3.5" fill="currentColor" /></>,
  gladiator: <><path fill="currentColor" d="M42 86 V62 a18 18 0 0 1 36 0 V86 L68 80 V74 H52 V80 Z" /><path fill="#0B0A09" d="M47 62 H73 V67 H63 V80 H57 V67 H47 Z" /><path {...S} strokeWidth={5} d="M44 44 Q60 22 76 44" /></>,
  // Bagage technique
  explorer: <><circle {...S} strokeWidth={4} cx="60" cy="60" r="22" /><path fill="currentColor" d="M60 40 L66 60 H54 Z" /><path fill="currentColor" opacity=".45" d="M60 80 L54 60 H66 Z" /></>,
  technician: <><circle {...S} strokeWidth={4.5} cx="51" cy="60" r="14" /><circle {...S} strokeWidth={4.5} cx="69" cy="60" r="14" /></>,
  strategist: <><path {...S} strokeWidth={3.5} d="M44 76 L60 44 L78 70 L44 76" /><circle cx="44" cy="76" r="6" fill="currentColor" /><circle cx="60" cy="44" r="6" fill="currentColor" /><circle cx="78" cy="70" r="6" fill="currentColor" /></>,
  architect: <><path {...S} strokeWidth={4} d="M60 37 L81 49 V72 L60 84 L39 72 V49 Z" /><path {...S} strokeWidth={4} d="M39 49 L60 61 L81 49 M60 61 V84" /></>,
  mastermind: <><path {...S} strokeWidth={4} d="M60 34 L82 54 L60 88 L38 54 Z" /><path {...S} strokeWidth={3} d="M38 54 H82 M49 54 L60 88 L71 54 M49 54 L55 42 M71 54 L65 42" /></>,
}

const RANK = new Map([...INTENSITY_LEVELS, ...TECHNIQUE_LEVELS].map((l) => [l.id, (INTENSITY_LEVELS.includes(l) ? INTENSITY_LEVELS : TECHNIQUE_LEVELS).indexOf(l)]))

export default function PersonaAvatar({ level, className = 'h-20 w-20', rank: rankOverride, label: labelOverride }: { level: PersonaLevel | null; className?: string; rank?: number; label?: string }) {
  const uid = useId().replace(/:/g, '')
  const tone = level ? TONES[level.tone] : '#4A443C'
  const rank = rankOverride ?? (level ? RANK.get(level.id) ?? 0 : -1)
  const label = labelOverride ?? (level ? `Avatar ${level.name}` : 'Avatar non renseigné')
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={label} className={className} data-persona={level?.id ?? 'none'}>
      <defs>
        <radialGradient id={`bg${uid}`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#2A2520" />
          <stop offset="1" stopColor="#0B0A09" />
        </radialGradient>
        <linearGradient id={`ring${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6C988" />
          <stop offset=".5" stopColor="#C9A15B" />
          <stop offset="1" stopColor="#7A5E2C" />
        </linearGradient>
      </defs>
      {/* Halo de rang */}
      {rank >= 3 && <circle cx="60" cy="60" r="58" fill={tone} opacity=".14" />}
      <circle cx="60" cy="60" r="54" fill={`url(#bg${uid})`} />
      <circle cx="60" cy="60" r="52" fill="none" stroke={level ? `url(#ring${uid})` : '#4A443C'} strokeWidth="3" />
      <circle cx="60" cy="60" r="45" fill="none" stroke={tone} strokeWidth="1.5" strokeDasharray={rank >= 2 ? '2 4' : undefined} opacity=".8" />
      {/* Touche brésilienne */}
      {level && <><path d="M30 98 A45 45 0 0 0 60 108" fill="none" stroke={BR_GREEN} strokeWidth="3" strokeLinecap="round" /><path d="M60 108 A45 45 0 0 0 90 98" fill="none" stroke={BR_YELLOW} strokeWidth="3" strokeLinecap="round" /></>}
      {/* Laurier pour les rangs supérieurs */}
      {rank >= 4 && [-1, 1].map((side) => (
        <g key={side} fill={tone} opacity=".9" transform={side < 0 ? undefined : 'translate(120 0) scale(-1 1)'}>
          {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={18 + k * 2} cy={78 - k * 13} rx="3" ry="6.5" transform={`rotate(${-25 + k * 12} ${18 + k * 2} ${78 - k * 13})`} />)}
        </g>
      ))}
      {/* Marques de rang */}
      {rank >= 0 && Array.from({ length: rank + 1 }, (_, k) => {
        const x = 60 + (k - rank / 2) * 9
        return <path key={k} d={`M${x} 9 l3 3 -3 3 -3 -3 Z`} fill="#E6C988" />
      })}
      <g data-glyph="" style={{ color: level ? '#E6C988' : '#4A443C' }}>
        {level ? GLYPHS[level.id] : <text x="60" y="74" textAnchor="middle" fontSize="40" fontWeight="800" fill="currentColor" fontFamily="Barlow Condensed, sans-serif">?</text>}
      </g>
    </svg>
  )
}
