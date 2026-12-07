import { Link } from 'react-router-dom'
import type { Mission, MissionGoal } from '../lib/fighterActions'
import { Chevron } from './Icons'

const GOAL_ICON: Record<MissionGoal, string> = { data: '⏱', garra: '🔥', conquista: '🏅', enrich: '✦', statut: '⬆' }

/* Missions du Chief of Staff (3 maximum), chacune avec son bénéfice concret. */
export default function MissionList({ missions }: { missions: Mission[] }) {
  return (
    <>
      {missions.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {missions.map((m, k) => (
            <li key={m.key} className="min-w-0">
              <Link
                to={m.to}
                className={`group flex h-full flex-col gap-3 rounded-2xl border p-4 transition hover:border-gold/60 active:scale-[0.99] ${k === 0 ? 'border-gold/50 bg-gradient-to-br from-gold/15 to-panel' : 'border-line bg-panel'}`}
              >
                <span className="flex items-start gap-3">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-carbon text-lg">
                    {GOAL_ICON[m.goal]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight text-bone">{m.title}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-ash">{m.detail}</span>
                  </span>
                  <Chevron className="mt-1 h-4 w-4 shrink-0 text-ash transition group-hover:translate-x-0.5" />
                </span>
                <span className="mt-auto flex flex-wrap gap-1.5">
                  {m.benefits.map((b) => (
                    <span key={b} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${/pts/.test(b) ? 'gold' : 'border border-gold/40 text-gold-light'}`}>
                      {b}
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-line bg-panel p-4 text-sm text-ash">Rien d’urgent : profite du tatami.</p>
      )}
    </>
  )
}
