/* Panneau « Ma progression » de l'Accueil (RW-0001). Les forces, techniques à renforcer et le style
   sont calculés par lib/evaluation (arbitrage du 09/12 : l'Arsenal est la source unique). */
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

/* Contrôle UAT PO du 12/12 : la tuile distingue les stripes acquises (5 badges = 1 stripe) de celles restant à acquérir. */
export const stripesText = (acquired: number, remaining: number) =>
  `${acquired} stripe${acquired > 1 ? 's' : ''} acquise${acquired > 1 ? 's' : ''} · ${remaining} à acquérir`

export function progressTile(status: { next?: { name: string }; remainingHours: number; remainingStripes: number; stripes: number }) {
  if (!status.next) return { value: 'Max', detail: '', label: 'Statut atteint' }
  return { value: `${fr(Math.ceil(status.remainingHours))} h`, detail: stripesText(status.stripes, status.remainingStripes), label: `Vers ${status.next.name}` }
}
