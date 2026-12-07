import { useProgression } from '../hooks/useProgression'
import TrainingRhythmCard from './TrainingRhythmCard'
import MissionList from './MissionList'

/* Revue PO 07/12/2026 : « Mon rythme d'entraînement » remplace l'engagement hebdomadaire (aucun objectif à saisir). */
export default function WeeklyEngagement() {
  const p = useProgression()
  if (!p.member) return null
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <TrainingRhythmCard rhythm={p.rhythm} />
      {p.missions.length > 0 && (
        <section aria-labelledby="missions-title" className="min-w-0">
          <h2 id="missions-title" className="font-fight mb-3 text-3xl text-bone sm:text-4xl">Mes objectifs</h2>
          <MissionList missions={p.missions} />
        </section>
      )}
    </div>
  )
}
