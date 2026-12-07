import { Link } from 'react-router-dom'

// Sprint 1 UX 2.0 (ESG-0033) : entrée Inspiration.
// Le suivi des combattants et leurs vidéos (US-005) ne sont pas encore développés :
// état vide explicite, sans contenu, données ni vignettes fictives.
export default function Inspiration() {
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Inspiration</p>
        <h1 className="font-fight mt-1 text-4xl text-bone sm:text-5xl">Les combattants qui m’inspirent</h1>
        <span className="brush mt-1 block h-2.5 w-32" aria-hidden="true" />
      </header>
      <section className="card max-w-3xl p-5 sm:p-6">
        <p className="text-sm text-bone">Le suivi de tes combattants favoris et de leurs dernières vidéos n’est pas encore disponible.</p>
        <p className="mt-2 text-sm text-ash">En attendant, nourris ta culture martiale :</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li><Link to="/culture" className="inline-block rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold text-bone hover:border-gold/60">Culture JJB</Link></li>
          <li><Link to="/presentes" className="inline-block rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold text-bone hover:border-gold/60">Mes cadeaux</Link></li>
        </ul>
      </section>
    </div>
  )
}
