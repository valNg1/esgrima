import PersonaAvatar from './PersonaAvatar'
import { FIGHTER_STATUSES, type FighterStatus } from '../lib/fighterConfig'
import type { PersonaTone } from '../lib/personas'

const TONE: Record<string, PersonaTone> = { rookie: 'ember', practitioner: 'bronze', fighter: 'gold', warrior: 'crimson', elite: 'laurel', mastermind: 'royal' }

/* Médaillon de statut : réutilise les avatars SVG ESGRIMA ; le cadre s'enrichit avec le rang (marques, halo, laurier). */
export default function FighterMedallion({ status, className = 'h-28 w-28' }: { status: FighterStatus; className?: string }) {
  const rank = FIGHTER_STATUSES.findIndex((s) => s.id === status.id)
  return (
    <PersonaAvatar
      level={{ id: status.avatar, name: status.name, min: status.minXp, description: status.tagline, tone: TONE[status.id] ?? 'gold' }}
      rank={rank}
      label={`Médaillon ${status.name}`}
      className={className}
    />
  )
}
