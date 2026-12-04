import { useState } from 'react'
import type { Technique } from '../types'
import { normalizeText } from '../lib/text'

export default function TechniquePicker({ techniques, value, onChange }: { techniques: Technique[]; value: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState('')
  if (!techniques.length) return <p className="text-sm text-stone-500">Aucune technique dans la bibliothèque.</p>
  const nq = normalizeText(q)
  const shown = [...techniques].filter((t) => !nq || normalizeText(t.name).includes(nq)).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  return (
    <div className="rounded-lg border border-stone-200">
      <input className="w-full border-b border-stone-200 px-3 py-2 text-sm outline-none" placeholder="Filtrer les techniques…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="max-h-48 overflow-auto p-2">
        {shown.map((t) => (
          <label key={t.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-stone-50">
            <input type="checkbox" checked={value.includes(t.id)} onChange={() => toggle(t.id)} />
            {t.name}
          </label>
        ))}
      </div>
    </div>
  )
}
