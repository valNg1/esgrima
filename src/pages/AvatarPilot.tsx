import AvatarM1 from '../components/AvatarM1'
import { M1_LOOKS } from '../lib/avatarM1'
import { RANKS } from '../lib/rank'

const EXPRESSION_LABEL: Record<string, string> = { sourire: 'sourire', determine: 'déterminé', serieux: 'sérieux', veteran: 'vétéran' }
const ORIENTATION_LABEL: Record<string, string> = { face: 'face', 'trois-quarts': 'trois-quarts', profil: 'profil' }


export default function AvatarPilot() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-bone">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">ESG-0096 · Avatars évolutifs</p>
        <h1 className="font-fight mt-1 text-4xl sm:text-5xl">Morphotype M1 · six statuts</h1>
        <p className="mt-2 max-w-2xl text-sm text-ash">
          Proposition graphique soumise à la validation du PO : même visage reconnaissable, expression, orientation, tenue, cadre et lumière évoluent avec le statut.
          Les six statuts sont ceux de l’application, sans protège-dents.
        </p>
      </header>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {RANKS.map((rank, i) => {
          const look = M1_LOOKS[i]
          return (
            <li key={rank.id} className="carbon rounded-2xl border border-line p-3 text-center sm:p-4">
              <div className="mx-auto aspect-square w-full max-w-64"><AvatarM1 statusId={rank.id} label={`Avatar M1, statut ${rank.name}`} /></div>
              <h2 className="font-fight mt-3 text-2xl">{rank.name}</h2>
              <p className="text-xs text-ash">{ORIENTATION_LABEL[look.orientation]} · {EXPRESSION_LABEL[look.expression]}</p>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
