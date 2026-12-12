import MaProgression from '../components/MaProgression'
import { useFighterData } from '../hooks/useFighterData'

/* Pré-UAT PO du 12/12 (16h27) : l'onglet Progression ne contient que « Ma progression ». L'ancien contenu (profil détaillé,
   badges, seuils) est conservé, sans suppression, sur /profil-detaille. */
export default function ProgressionPage() {
  const data = useFighterData()
  if (!data.p.member) return null
  return <div className="mx-auto max-w-6xl"><MaProgression data={data} /></div>
}
