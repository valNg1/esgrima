import { useProgression } from '../hooks/useProgression'
import { formatDateFr } from '../lib/dates'
import ConquistaMedallion from '../components/ConquistaMedallion'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default function ConquistasPage() {
  const p = useProgression()
  if (!p.member) return null
  const unlocked = p.conquistas.filter((c) => c.state === 'unlocked').length
  const focusName = (id?: string) => p.library.find((t) => t.id === id)?.name

  return (
    <div className="space-y-5">
      <header className="carbon rounded-3xl border border-gold/30 p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Progression</p>
        <h1 className="font-fight mt-1 text-5xl text-bone sm:text-6xl">Mes accomplissements</h1>
        <p className="mt-2 text-sm text-ash"><strong className="text-gold-light">{unlocked} / {p.conquistas.length} débloquées</strong> · calculées à partir de ton Journal et de tes expériences. Ils ne donnent pas de points d’expérience supplémentaires.</p>
      </header>

      <ul aria-label="Collection des accomplissements" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {p.conquistas.map((c) => (
          <li key={c.id} className={`flex gap-4 rounded-3xl border p-4 sm:p-5 ${c.state === 'unlocked' ? 'border-gold/60 bg-gradient-to-br from-gold/10 via-panel to-blood/10' : 'border-line bg-panel'}`}>
            <ConquistaMedallion id={c.id} name={c.name} state={c.state} progress={c.progress} className="h-24 w-24 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl leading-tight text-bone">{c.name}</p>
              <p className="text-sm text-gold-light">{c.meaning}</p>
              <p className="mt-1 text-xs text-ash">{c.condition}</p>
              {c.state === 'unlocked' ? (
                <p className="mt-2 text-sm font-semibold text-bone">✅ Débloquée le {formatDateFr(c.unlockedOn!)}</p>
              ) : c.id === 'a-volta' ? (
                <p className="mt-2 text-xs text-ash">Elle se débloque le jour où tu reviens après une longue pause. Aucune pause n’efface tes acquis.</p>
              ) : (
                <>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-carbon" role="progressbar" aria-label={`Progression ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(c.progress * 100)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-gold-dark to-gold-light" style={{ width: `${Math.max(2, c.progress * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-bone">{nf(c.value)} / {nf(c.target)} {c.unit}{c.id === 'especialista' && focusName(c.focus) ? ` · ${focusName(c.focus)}` : ''}</p>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
