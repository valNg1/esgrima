import { useState } from 'react'
import { parseGiftImport, type GiftImportItem, type ImportError } from '../lib/gifts'

export default function GiftImport({ onImport }: { onImport: (items: GiftImportItem[], isTest: boolean) => Promise<void> }) {
  const [text, setText] = useState('')
  const [isTest, setIsTest] = useState(false)
  const [items, setItems] = useState<GiftImportItem[] | null>(null)
  const [errors, setErrors] = useState<ImportError[]>([])
  const [done, setDone] = useState<string | null>(null)
  const [fail, setFail] = useState<string | null>(null)

  function check() {
    const r = parseGiftImport(text)
    setItems(r.items); setErrors(r.errors); setDone(null); setFail(null)
  }
  async function run() {
    if (!items?.length) return
    try {
      await onImport(items, isTest)
      setDone(`${items.length} contenu${items.length > 1 ? 's' : ''} importé${items.length > 1 ? 's' : ''}`)
      setItems(null); setText('')
    } catch (e) { setFail(e instanceof Error ? e.message : 'Import impossible') }
  }
  const n = items?.length ?? 0
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">Contenus (JSON ou CSV, colonnes : external_key, category, title, teaser, body, media_url, source_label, source_url, tags, families, status)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="mt-1 w-full rounded-xl border border-sand-dark p-3 font-mono text-xs" />
      </label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isTest} onChange={(e) => setIsTest(e.target.checked)} /> Marquer comme test (recette)</label>
      <button type="button" onClick={check} className="rounded-full border border-brand-green px-4 py-2 text-sm text-brand-green">Vérifier</button>
      {items && <p className="text-sm">{n} contenu{n > 1 ? 's' : ''} valide{n > 1 ? 's' : ''}{errors.length ? `, ${errors.length} erreur(s)` : ''}</p>}
      {errors.length > 0 && <ul className="text-sm text-red-700">{errors.map((e, i) => <li key={i}>Ligne {e.line} : {e.message}</li>)}</ul>}
      {n > 0 && <button type="button" onClick={() => void run()} className="rounded-full bg-brand-green px-4 py-2 text-sm font-semibold text-white">Importer {n} contenu{n > 1 ? 's' : ''}</button>}
      {done && <p role="status" className="text-sm text-brand-green">{done}</p>}
      {fail && <p role="alert" className="text-sm text-red-700">{fail}</p>}
    </div>
  )
}
