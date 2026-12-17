import { useState } from 'react'
import FighterAvatar from './FighterAvatar'
import { MORPHOTYPES, isMorphotype, statusNameAt, type Morphotype } from '../lib/avatars'
import { STATUS_LEVELS } from '../lib/fighterStatus'
import { saveAvatarMorphotype } from '../lib/api'
import { useRows } from '../hooks/useRows'

/* ESG-0096 : choix du morphotype dans le profil ; le portrait suit automatiquement le statut Fighter réel (calculé ailleurs).
   Les options de personnalisation fine (peau, cheveux, accessoires) ne sont pas fonctionnelles : elles exigent des calques non fournis. */
export default function ProfileAvatar({ statusIndex }: { statusIndex: number }) {
  const profiles = useRows<{ avatar_morphotype: string | null }>('practitionerProfiles')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const stored = profiles.rows[0]?.avatar_morphotype
  const chosen: Morphotype | null = isMorphotype(stored) ? stored : null
  const name = statusNameAt(statusIndex)

  async function choose(next: Morphotype) {
    if (saving || next === chosen) return
    setSaving(true); setMessage('')
    try {
      await saveAvatarMorphotype(next)
      profiles.setRows([{ ...(profiles.rows[0] ?? {}), avatar_morphotype: next }])
      setMessage('Morphotype enregistré.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error))
    } finally { setSaving(false) }
  }

  return (
    <section aria-labelledby="avatar-titre" className="mt-4 rounded-2xl border border-line p-4">
      <h3 id="avatar-titre" className="font-display text-xl text-bone">Mon avatar</h3>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        <div className="h-36 w-36 shrink-0 sm:h-44 sm:w-44">
          <FighterAvatar morphotype={chosen} statusIndex={statusIndex} label={chosen ? `Mon avatar ${chosen}, statut ${name}` : 'Avatar non choisi'} />
        </div>
        <div className="min-w-full flex-1 sm:min-w-0">
          {!chosen && <p className="text-sm text-ash">Choisis ton morphotype : ton portrait évoluera tout seul avec ton statut.</p>}
          <div role="radiogroup" aria-label="Morphotype" className="mt-2 grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
            {MORPHOTYPES.map((m) => (
              <label key={m.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-sm ${chosen === m.id ? 'border-gold bg-gold/10 text-gold-light' : 'border-line text-bone'}`}>
                <input type="radio" name="morphotype" className="sr-only" value={m.id} checked={chosen === m.id} disabled={saving || Boolean(profiles.error)} onChange={() => void choose(m.id)} />
                <span className="h-9 w-9 shrink-0"><FighterAvatar morphotype={m.id} statusIndex={statusIndex} label={`Aperçu ${m.label}`} className="h-full w-full" /></span>
                <span>{m.label}</span>
              </label>
            ))}
          </div>
          <span role="status" className="mt-2 block text-sm text-ash">{profiles.error || message}</span>
        </div>
      </div>
      {chosen && (
        <ol aria-label="Évolution de l’avatar" className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STATUS_LEVELS.map((level, i) => (
            <li key={level.id} className={`text-center text-xs ${i === statusIndex ? 'text-gold-light' : 'text-ash'}`}>
              <div className={`mx-auto aspect-square w-full max-w-24 ${i === statusIndex ? 'ring-2 ring-gold rounded-2xl' : i > statusIndex ? 'opacity-45 grayscale' : ''}`}>
                <FighterAvatar morphotype={chosen} statusIndex={i} label={`${chosen} ${level.name}`} />
              </div>
              <span className="mt-1 block">{level.name}</span>
              {i === statusIndex && <span className="block font-semibold">Statut actuel</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

