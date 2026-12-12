import TechnicalConquest from './TechnicalConquest'
import { radarAxes } from '../lib/radarProfile'
import type { useFighterData } from '../hooks/useFighterData'

/* Retour UAT PO du 12/12 (17h22) : « Ma conquête technique » est un composant partagé, alimenté par la même source de données
   (useFighterData) sur l'Accueil et dans l'onglet Techniques. Pas de troisième matrice. */
export default function ConquestSection({ data, initialFamily, initialBelt }: { data: ReturnType<typeof useFighterData>; initialFamily?: string | null; initialBelt?: string | null }) {
  const { rating, matrix, groups, matrixReady } = data
  if (!matrixReady) return null
  const radar = radarAxes({ techniques: rating.techniques, assessments: rating.assessments })
  return <TechnicalConquest initialFamily={initialFamily} initialBelt={initialBelt} radar={radar} matrix={matrix} own={{ techniques: rating.techniques, assessments: rating.assessments }}
    arsenal={groups} pending={rating.pending} errors={rating.errors} onRate={(row, field, value) => void rating.rate(row, field, value)} />
}
