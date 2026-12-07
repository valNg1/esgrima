import { useProgression } from '../hooks/useProgression'
import GarraCard from './GarraCard'
import MissionList from './MissionList'

/* Sprint 2 (DEC-UX2-08) : engagement hebdomadaire et objectifs, désormais dans Entraînement. */
export default function WeeklyEngagement() {
  const p = useProgression()
  if (!p.member) return null
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <GarraCard garra={p.garra} settings={p.settings} onChange={p.setSettings} />
      {p.missions.length > 0 && (
        <section aria-labelledby="missions-title" className="min-w-0">
          <h2 id="missions-title" className="font-fight mb-3 text-3xl text-bone sm:text-4xl">Mes objectifs</h2>
          <MissionList missions={p.missions} />
        </section>
      )}
    </div>
  )
}
