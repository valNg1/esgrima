import { Link } from 'react-router-dom'
import type { PlayAction, PlayKind } from '../lib/playActions'
import { Chevron } from './Icons'

const ICON: Record<PlayKind, string> = { rate: '⭐', hours: '⏱', review: '🎯', gift: '🎁', task: '✔', lesson: '🥋' }
const TONE: Record<PlayKind, string> = {
  rate: 'border-gold/50 from-gold/15', hours: 'border-line from-gold/5', review: 'border-blood/50 from-blood/20',
  gift: 'border-gold/40 from-gold/15', task: 'border-line from-coal', lesson: 'border-line from-coal',
}

export default function PlayActions({ actions }: { actions: PlayAction[] }) {
  return (
    <section data-home="a-toi-de-jouer" aria-labelledby="play-title" className="min-w-0">
      <h2 id="play-title" className="font-fight mb-3 text-2xl text-bone">À toi de jouer</h2>
      {actions.length ? (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {actions.map((a) => (
            <li key={a.key} className="min-w-0">
              <Link to={a.to} className={`flex min-h-16 items-center gap-3 rounded-2xl border bg-gradient-to-r to-panel p-3.5 transition hover:border-gold/60 active:scale-[0.99] ${TONE[a.kind]}`}>
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-carbon/70 text-xl">{ICON[a.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight text-bone">{a.title}</span>
                  <span className="block truncate text-xs text-ash">{a.detail}</span>
                </span>
                <Chevron className="h-5 w-5 shrink-0 text-ash" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-2xl border border-line bg-panel p-4 text-sm text-ash">Tout est à jour. Rendez-vous sur le tatami 🥋</p>}
    </section>
  )
}
