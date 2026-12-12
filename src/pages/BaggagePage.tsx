import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { arsenalProgress } from '../lib/evaluation'
import { MAIN_FAMILIES, familyProfile, type MainFamily } from '../lib/families'
import { updateRow } from '../lib/api'
import type { Technique } from '../types'
import ConquestSection from '../components/ConquestSection'
import { useFighterData } from '../hooks/useFighterData'

/* Retour UAT PO du 12/12 (17h22) : l'ancienne Technical Fighter Matrix est supprimée de « Mes techniques ». La page affiche le composant
   partagé « Ma conquête technique » (mêmes huit familles, damiers, barre des ceintures, couleurs, hors référentiel, compteurs, évaluations),
   alimenté par la même source de données que l'Accueil. Les techniques sans famille restent classables ici. */
export default function BaggagePage() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques')
  const staff = useStaffIds()
  const [params] = useSearchParams()
  const [classified, setClassified] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ id: string; text: string; error?: boolean } | null>(null)
  const data = useFighterData(classified)
  if (!member) return null
  const me = member.user_id
  const library = libraryTechniques(techniques.rows, me, staff).map((t) => (classified[t.id] ? { ...t, category: classified[t.id] } : t))
  const profile = familyProfile(arsenalProgress(data.rating.assessments, library).rows)
  const canClassify = (t: Technique) => t.owner_id === me || member.role === 'admin'

  async function classify(t: Technique, family: MainFamily) {
    setNotice(null)
    try {
      await updateRow('techniques', t.id, { category: family })
      setClassified((c) => ({ ...c, [t.id]: family }))
      setNotice({ id: t.id, text: `« ${t.name} » rangée dans ${family}.` })
    } catch (e) {
      setNotice({ id: t.id, text: `Classement non enregistré : ${e instanceof Error ? e.message : String(e)}`, error: true })
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-fight break-words text-[2.5rem] text-bone sm:text-5xl">Mes techniques</h1>
        {data.assessments.error && <p className="mt-2 text-red-400">Notes indisponibles : {data.assessments.error}</p>}
        {!data.matrixReady && !data.assessments.error && <p className="mt-2 text-ash">Chargement…</p>}
      </header>
      <ConquestSection data={data} initialFamily={params.get('famille')} initialBelt={params.get('grade')} />

      {profile.toClassify.length > 0 && (
        <section aria-label="Techniques à classer" className="card p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">Techniques à classer</h2>
          <p className="text-sm text-ash">Range chaque technique dans une famille pour qu’elle compte dans ton profil.</p>
          <ul className="mt-3 space-y-2">
            {profile.toClassify.map((t) => (
              <li key={t.id} className="flex flex-col gap-1 border-t border-line pt-2 sm:flex-row sm:items-center sm:gap-3">
                <Link to={`/capsule/${t.id}`} className="min-w-0 break-words font-semibold text-bone hover:text-gold-light sm:flex-1">{t.name}</Link>
                {canClassify(t as Technique)
                  ? <select aria-label={`Famille de « ${t.name} »`} className="input w-full sm:w-auto" value="" onChange={(e) => void classify(t as Technique, e.target.value as MainFamily)}>
                      <option value="">Choisir une famille…</option>{MAIN_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}</select>
                  : <span className="text-xs text-ash">À classer par ton professeur.</span>}
                {notice?.id === t.id && notice.error && <p role="alert" className="text-xs text-red-400">{notice.text}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {notice && !notice.error && <p role="status" className="text-sm text-emerald-400">{notice.text}</p>}
    </div>
  )
}
