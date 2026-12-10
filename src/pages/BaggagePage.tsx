import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { arsenalProgress } from '../lib/evaluation'
import { MAIN_FAMILIES, familyProfile, isMainFamily, type MainFamily } from '../lib/families'
import { assessTechnique, updateRow } from '../lib/api'
import type { Technique, TechniqueAssessment } from '../types'
import AssessmentList, { type Assessment } from '../components/AssessmentList'
import SpiderChart from '../components/SpiderChart'

/* ESG-0061 (10/12) — Techniques, version simplifiée demandée par le PO : profil par famille en spider chart,
   techniques de la famille notées sur les trois axes (l'Arsenal reste la source unique), techniques à classer. */
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default function BaggagePage() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques')
  const assessments = useRows<TechniqueAssessment>('assessments')
  const staff = useStaffIds()
  const [params, setParams] = useSearchParams()
  const [local, setLocal] = useState<Record<string, Partial<Assessment>>>({})
  const [classified, setClassified] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ id: string; text: string; error?: boolean } | null>(null)
  if (!member) return null
  const me = member.user_id
  const library = libraryTechniques(techniques.rows, me, staff).map((t) => (classified[t.id] ? { ...t, category: classified[t.id] } : t))
  const merged = assessments.rows.map((a) => ({ ...a, ...(local[a.technique_id] ?? {}) }))
  Object.entries(local).forEach(([id, patch]) => { if (!merged.some((a) => a.technique_id === id)) merged.push({ user_id: me, technique_id: id, efficacy: null, difficulty: null, preference: null, updated_at: '', ...patch }) })
  const progress = arsenalProgress(merged as TechniqueAssessment[], library)
  const profile = familyProfile(progress.rows)
  const famille = params.get('famille')
  const selected = isMainFamily(famille) ? famille : null
  const axis = profile.axes.find((a) => a.family === selected)
  const canClassify = (t: Technique) => t.owner_id === me || member.role === 'admin'
  const persisted = Object.fromEntries(merged.map((a) => [a.technique_id, { ease: a.ease ?? null, efficacy: a.efficacy, experience: a.experience ?? null, difficulty: a.difficulty, preference: a.preference } satisfies Assessment]))

  async function classify(t: Technique, family: MainFamily) {
    setNotice(null)
    try {
      await updateRow('techniques', t.id, { category: family })
      setClassified((c) => ({ ...c, [t.id]: family }))
      setNotice({ id: t.id, text: `« ${t.name} » rangée dans ${family}.` })
    } catch (e) {
      setNotice({ id: t.id, text: `Classement non enregistré : ${e instanceof Error ? e.message : String(e)}`, error: true })
    }
  }

  return (
    <div className="space-y-5">
      <header className="carbon rounded-3xl border border-line p-5 lg:p-7">
        <h1 className="font-fight break-words text-[2.5rem] text-bone sm:text-5xl">Mes techniques</h1>
        <Link to="/referentiel" className="mt-2 inline-block text-sm text-gold-light underline">Consulter le référentiel technique (Base JJB et fiches ESGRIMA) →</Link>
        <p className="mt-1 text-sm text-ash">Ton profil par famille, de 1 à 5. Touche une famille pour noter ses techniques en facilité, efficacité et expérience.</p>
        {techniques.loading || assessments.loading ? <p className="mt-4 text-ash">Chargement…</p>
          : assessments.error ? <p className="mt-4 text-red-400">Notes indisponibles : {assessments.error}</p>
          : <div className="mt-2"><SpiderChart axes={profile.axes} selected={selected} onSelect={(f) => setParams({ famille: f }, { replace: true })} /></div>}
      </header>

      {axis && !techniques.loading && !assessments.loading && !assessments.error && (
        <section aria-label={axis.family} className="card p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">{axis.family}</h2>
          <p className="text-sm text-ash">{axis.value == null ? 'Pas encore évaluée' : `${fr(axis.value)}/5`} · {axis.evaluated} technique{axis.evaluated > 1 ? 's' : ''} évaluée{axis.evaluated > 1 ? 's' : ''} sur {axis.total}</p>
          {axis.techniques.length ? <div className="mt-3">
            <AssessmentList key={`${axis.family}-${assessments.rows.length}`} filters={false} techniques={axis.techniques} assessments={persisted}
              save={async (id, patch) => {
                const [[field, value]] = Object.entries(patch) as [keyof Assessment, number][]
                await assessTechnique(id, field as 'ease' | 'efficacy' | 'experience', value)
                setLocal((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), [field]: value } }))
              }} />
          </div> : <p className="mt-3 text-sm text-ash">Aucune technique dans cette famille.</p>}
        </section>
      )}

      {profile.toClassify.length > 0 && (
        <section aria-label="Techniques à classer" className="card p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">Techniques à classer</h2>
          <p className="text-sm text-ash">Range chaque technique dans une famille pour qu’elle compte dans ton profil.</p>
          <ul className="mt-3 space-y-2">
            {profile.toClassify.map((t) => (
              <li key={t.id} className="flex flex-col gap-1 border-t border-line pt-2 sm:flex-row sm:items-center sm:gap-3">
                <Link to={`/capsule/${t.id}`} className="min-w-0 break-words font-semibold text-bone hover:text-gold-light sm:flex-1">{t.name}</Link>
                {canClassify(t as Technique)
                  ? <select aria-label={`Famille de « ${t.name} »`} className="input w-full sm:w-auto" value="" onChange={(e) => void classify(t as Technique, e.target.value as MainFamily)}>
                      <option value="">Choisir une famille…</option>{MAIN_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}</select>
                  : <span className="text-xs text-ash">À classer par ton professeur.</span>}
                {notice?.id === t.id && notice.error && <p role="alert" className="text-xs text-red-400">{notice.text}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {notice && !notice.error && <p role="status" className="text-sm text-emerald-400">{notice.text}</p>}
    </div>
  )
}
