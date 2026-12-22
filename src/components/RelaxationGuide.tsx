import { RELAXATION_QUESTIONS } from '../lib/relaxation'

/* Aide à la saisie du relâchement (retour PO du 22/12/2026). Repères indicatifs, jamais de calcul : la note reste choisie par le pratiquant. À valider par le DT. */
export default function RelaxationGuide() {
  return (
    <details className="rounded-xl border border-line p-3 text-sm">
      <summary className="cursor-pointer">Comment noter le relâchement ?</summary>
      <div className="mt-2 space-y-2">
        <p className="text-ash">Repères indicatifs (à valider) : la tension utile est ciblée et brève, pas absente.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>1 : crispé en continu, je force et je m’épuise vite.</li>
          <li>3 : relâché par moments, mais je retombe dans la force sous pression.</li>
          <li>5 : relâché, avec de petits ajustements, et je ne tends qu’au bon moment, par exemple pour finir.</li>
        </ul>
        <p>Pour t’aider à choisir :</p>
        <ul className="list-disc space-y-1 pl-5">{RELAXATION_QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
        <p className="text-ash">Ces questions ne calculent rien : c’est toi qui choisis la note.</p>
      </div>
    </details>
  )
}
