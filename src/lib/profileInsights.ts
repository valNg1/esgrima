/* Panneau « Ma progression » de l'Accueil (RW-0001). Les forces, techniques à renforcer et le style
   sont calculés par lib/evaluation (arbitrage du 09/12 : l'Arsenal est la source unique). */
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export function progressTile(status: { next?: { name: string }; remainingHours: number; remainingStripes: number }) {
  if (!status.next) return { value: 'Max', detail: '', label: 'Statut atteint' }
  return { value: `${fr(Math.ceil(status.remainingHours))} h`,
    detail: `${status.remainingStripes} stripe${status.remainingStripes > 1 ? 's' : ''}`, label: `Vers ${status.next.name}` }
}
