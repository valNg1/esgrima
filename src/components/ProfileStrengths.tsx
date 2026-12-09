import { useState } from 'react'
import { useRows } from '../hooks/useRows'
import { saveProfileStrengths } from '../lib/api'

export default function ProfileStrengths() {
  const profiles = useRows<{ strengths: string[] }>('practitionerProfiles')
  const [draft, setDraft] = useState<string[] | null>(null)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const strengths = profiles.rows[0]?.strengths ?? []
  const fields = [0, 1, 2].map((index) => (draft ?? strengths)[index] ?? '')
  if (profiles.loading) return null
  return (
    <details className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Mes points forts déclarés{strengths.length ? ' · ' + strengths.join(', ') : ''}</summary>
      <form className="mt-2 grid gap-2" onSubmit={async (event) => {
        event.preventDefault()
        if (!draft || saving) return
        setSaving(true)
        setStatus('')
        try {
          const values = [...new Set(draft.map((field) => field.trim()).filter(Boolean))]
          await saveProfileStrengths(values)
          profiles.setRows([{ strengths: values }])
          setDraft(null)
          setStatus('Forces enregistrées.')
        } catch (error) {
          setStatus(error instanceof Error ? error.message : String(error))
        } finally { setSaving(false) }
      }}>
        {fields.map((value, index) => <label key={index} className="grid gap-1">
          Force {index + 1}
          <input className="input" maxLength={80} value={value} disabled={saving || Boolean(profiles.error)} onChange={(event) => {
            const next = [...fields]
            next[index] = event.target.value
            setDraft(next)
          }} />
        </label>)}
        <button className="btn-secondary" disabled={!draft || saving}>Enregistrer mes forces</button>
        <span role="status">{profiles.error || status}</span>
      </form>
    </details>
  )
}
