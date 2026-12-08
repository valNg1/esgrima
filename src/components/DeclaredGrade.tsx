import { useState } from 'react'
import { useRows } from '../hooks/useRows'
import { saveDeclaredGrade } from '../lib/api'

import { BELTS, type Belt } from '../lib/belts'

export default function DeclaredGrade() {
  const profiles = useRows<{ belt: Belt | null }>('practitionerProfiles')
  const [draft, setDraft] = useState<Belt | '' | null>(null)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const belt = profiles.rows[0]?.belt ?? ''
  if (profiles.loading) return null
  return (
    <form className="mt-3 flex flex-wrap items-end gap-2 text-sm" onSubmit={async (event) => {
      event.preventDefault()
      if (draft === null || saving) return
      setSaving(true)
      setStatus('')
      try {
        await saveDeclaredGrade(draft || null)
        profiles.setRows([{ belt: draft || null }])
        setDraft(null)
        setStatus('Grade enregistré.')
      } catch (error) {
        setStatus(error instanceof Error ? error.message : String(error))
      } finally { setSaving(false) }
    }}>
      <label className="grid gap-1">
        Grade JJB déclaré
        <select className="input" value={draft ?? belt} disabled={saving || Boolean(profiles.error)} onChange={(event) => {
          setDraft(event.target.value as Belt | '')
          setStatus('')
        }}>
          <option value="">Non renseigné</option>
          {Object.entries(BELTS).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <button className="btn-secondary" disabled={saving || draft === null}>Enregistrer</button>
      <span role="status">{profiles.error || status}</span>
    </form>
  )
}
