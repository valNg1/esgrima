import { useState } from 'react'

// Source officielle : page publiée et tenue à jour par le club. Aucun horaire n'est stocké dans ESGRIMA.
export const CLUB_PLANNING_URL = 'https://infinitycombat.fr/planning/'

export default function Planning() {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Infinity Combat</p>
          <h1 className="font-fight text-4xl text-bone">Planning du club</h1>
          <span className="brush mt-1 block h-2.5 w-32" aria-hidden="true" />
        </div>
        <a href={CLUB_PLANNING_URL} target="_blank" rel="noopener noreferrer" className="gold rounded-full px-4 py-2 text-sm font-semibold">Ouvrir le planning officiel ↗</a>
      </header>
      <p className="text-sm text-ash">Horaires publiés par le club, affichés en direct depuis son site officiel. Touche un planning pour l'agrandir.</p>
      <div className="relative overflow-hidden rounded-3xl border border-line bg-white">
        {!loaded && <p className="absolute inset-0 flex items-center justify-center text-sm text-ash" aria-hidden="true">Chargement du planning officiel…</p>}
        <iframe
          title="Planning officiel Infinity Combat"
          src={CLUB_PLANNING_URL}
          onLoad={() => setLoaded(true)}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="relative h-[78vh] w-full"
        />
      </div>
      <p className="text-xs text-stone-400">Planning indisponible ici ? Utilise « Ouvrir le planning officiel ». Les changements (jours fériés, stages) sont annoncés par le club.</p>
    </div>
  )
}
