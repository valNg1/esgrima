import StatusEmblem from './StatusEmblem'
import type { FighterStatus } from '../lib/fighterConfig'

/* Sprint 2 (DEC-UX2-07) : le médaillon de statut affiche désormais l'emblème Fighting Club du statut. */
export default function FighterMedallion({ status, className = 'h-28 w-28' }: { status: FighterStatus; className?: string }) {
  return <StatusEmblem status={status} className={className} />
}
