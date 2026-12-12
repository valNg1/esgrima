import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { libraryTechniques, matrixCrossRefs } from '../lib/sharing'
import { arsenalProgress } from '../lib/evaluation'
import { MAIN_FAMILIES, familyProfile, isMainFamily, type MainFamily } from '../lib/families'
import { assessTechnique, insertRow, updateRow } from '../lib/api'
import type { CrossRef, ReferenceTechnique, Technique, TechniqueAssessment } from '../types'
import AssessmentList, { type Assessment } from '../components/AssessmentList'
import TechnicalMatrix from '../components/TechnicalMatrix'
import CellTechniqueList, { type CellTechniqueRow } from '../components/CellTechniqueList'
import { FAIXA, MATRIX_BELTS, TIER_LABELS, buildMatrix, tierOf, formatScore, missingAxes, matrixScore, techniqueTier, type MatrixCriterion } from '../lib/matrix'

/* ESG-0061 puis ESG-0068 (10/12) — Mes techniques : la Technical Fighter Matrix remplace le spider chart.
   Une cellule (famille × grade) montre son score moyen et sa couverture séparément, les techniques évaluées avec leur score,
   les fiches non évaluées et les axes de progression. Recette PO du 11/12/2026 : chaque technique associée à la cellule, reliée ou non,
   se note directement sur efficacité, facilité et préférence ; la première note d'une fiche non reliée crée la technique personnelle
   et sa correspondance « identique ». Classement par technique (point fort, intermédiaire, axe d'amélioration, hors axes si préférence < 2).
   L'ouverture par famille et le classement des techniques sont conservés. */
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default function BaggagePage() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques')
  const assessments = useRows<TechniqueAssessment>('assessments')
  const references = useRows<ReferenceTechnique>('references', 'name')
  const crossRefs = useRows<CrossRef>('crossRefs')
  const staff = useStaffIds()
  const [params, setParams] = useSearchParams()
  const [local, setLocal] = useState<Record<string, Partial<Assessment>>>({})
  const [classified, setClassified] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ id: string; text: string; error?: boolean } | null>(null)
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [rowErrors, setRowErrors] = useState<Record<string, string | null>>({})
  const axisRef = useCallback((el: HTMLElement | null) => { el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }, [])
  if (!member) return null
  const me = member.user_id
  const library = libraryTechniques(techniques.rows, me, staff).map((t) => (classified[t.id] ? { ...t, category: classified[t.id] } : t))
  const merged = assessments.rows.map((a) => ({ ...a, ...(local[a.technique_id] ?? {}) }))
  Object.entries(local).forEach(([id, patch]) => { if (!merged.some((a) => a.technique_id === id)) merged.push({ user_id: me, technique_id: id, efficacy: null, difficulty: null, preference: null, updated_at: '', ...patch }) })
  const progress = arsenalProgress(merged as TechniqueAssessment[], library)
  const profile = familyProfile(progress.rows)
  const famille = params.get('famille')
  const selected = isMainFamily(famille) ? famille : null
  const grade = MATRIX_BELTS.find((b) => b === params.get('grade')) ?? null
  const axis = grade ? undefined : profile.axes.find((a) => a.family === selected)
  const matrix = buildMatrix({ references: references.rows, crossRefs: matrixCrossRefs(crossRefs.rows, me, staff), assessments: merged as TechniqueAssessment[], techniques: library })
  const cell = selected && grade ? matrix.cells.find((c) => c.family === selected && c.belt === grade) : undefined
  const byTechnique = new Map(merged.map((a) => [a.technique_id, a]))
  const cellRows: CellTechniqueRow[] = []
  if (cell) {
    const linkedRows: CellTechniqueRow[] = [], openRows: CellTechniqueRow[] = [], seen = new Set<string>()
    for (const r of cell.references) {
      if (!r.linked.length) {
        const key = `ref:${r.reference.id}`
        openRows.push({ key, name: r.reference.name, referenceName: r.reference.name, linked: false, values: {}, score: null, tier: null, missing: [], busy: pending[key], error: rowErrors[key] })
      }
      for (const l of r.linked) {
        if (seen.has(l.technique.id)) continue
        seen.add(l.technique.id)
        const a = byTechnique.get(l.technique.id), key = `tech:${l.technique.id}`
        linkedRows.push({ key, name: l.technique.name, referenceName: r.reference.name, linked: true,
          values: { efficacy: a?.efficacy ?? null, ease: a?.ease ?? null, preference: a?.preference ?? null },
          score: matrixScore(a), tier: techniqueTier(a), missing: missingAxes(a), busy: pending[key], error: rowErrors[key] })
      }
    }
    cellRows.push(...linkedRows, ...openRows)
  }
  const improve = cellRows.filter((r) => r.tier === 'ameliorer').sort((x, y) => x.score! - y.score! || x.name.localeCompare(y.name, 'fr'))
  const outsideAxes = cellRows.filter((r) => r.tier === 'hors_axes')
  const ready = !techniques.loading && !assessments.loading && !assessments.error && !references.loading && !crossRefs.loading
  const canClassify = (t: Technique) => t.owner_id === me || member.role === 'admin'
  const persisted = Object.fromEntries(merged.map((a) => [a.technique_id, { ease: a.ease ?? null, efficacy: a.efficacy, experience: a.experience ?? null, difficulty: a.difficulty, preference: a.preference } satisfies Assessment]))

  const save = async (id: string, patch: Assessment) => {
    const [[field, value]] = Object.entries(patch) as [keyof Assessment, number][]
    await assessTechnique(id, field as 'ease' | 'efficacy' | 'experience' | 'preference', value)
    setLocal((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), [field]: value } }))
  }

  async function rateCell(row: CellTechniqueRow, field: MatrixCriterion, value: number) {
    setRowErrors((e) => ({ ...e, [row.key]: null }))
    setPending((p) => ({ ...p, [row.key]: true }))
    try {
      let id = row.key.slice(5)
      if (!row.linked && cell) {
        const reference = cell.references.find((r) => `ref:${r.reference.id}` === row.key)!.reference
        const created = await insertRow<Technique>('techniques', { name: reference.name, category: cell.family, description: `Fiche créée depuis la matrice (référentiel : ${reference.name}).` })
        await insertRow('crossRefs', { technique_id: created.id, reference_id: reference.id, relation: 'identique' })
        id = created.id
        await Promise.all([techniques.reload(), crossRefs.reload()])
      }
      await assessTechnique(id, field, value)
      setLocal((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), [field]: value } }))
    } catch (e) {
      setRowErrors((er) => ({ ...er, [row.key]: `Note non enregistrée : ${e instanceof Error ? e.message : String(e)}` }))
    } finally {
      setPending((p) => ({ ...p, [row.key]: false }))
    }
  }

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
        <p className="mt-1 text-sm text-ash">Ta matrice technique : score /5 = moyenne de l’efficacité, de la facilité et de la préférence, et couverture du référentiel par famille et par grade. Touche une case pour voir et noter ses techniques.</p>
        {!ready && !assessments.error ? <p className="mt-4 text-ash">Chargement…</p>
          : assessments.error ? <p className="mt-4 text-red-400">Notes indisponibles : {assessments.error}</p>
          : <div className="mt-3"><TechnicalMatrix matrix={matrix} selected={cell ? { family: cell.family, belt: cell.belt } : null} onSelect={(f, b) => setParams({ famille: f, grade: b }, { replace: true })} /></div>}
      </header>

      {cell && ready && (
        <section aria-label={`${cell.family} · ${FAIXA[cell.belt]}`} className="card p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">{cell.family} · {FAIXA[cell.belt]}</h2>
          <p className="text-sm text-bone">{cell.score == null ? 'Score moyen : non évalué' : `Score moyen ${formatScore(cell.score)}/5 · ${TIER_LABELS[cell.state as keyof typeof TIER_LABELS].toLowerCase()}`}</p>
          <p className="text-sm text-ash">{cell.state === 'na' ? 'Non applicable : aucune technique du référentiel dans cette case.' : `Couverture ${cell.coverage.n}/${cell.coverage.N} techniques du référentiel`}</p>
          {cell.references.some((r) => r.score != null) && <>
            <h3 className="mt-4 font-semibold text-bone">Techniques évaluées</h3>
            <ul aria-label="Techniques évaluées" className="mt-1 space-y-1 text-sm">
              {cell.references.filter((r) => r.score != null).map((r) => (
                <li key={r.reference.id} className="flex flex-wrap justify-between gap-2 border-t border-line pt-1">
                  <span>{r.reference.name} <span className="text-ash">· {r.linked.map((l) => l.technique.name).join(', ')}</span></span>
                  <span className="font-semibold">{formatScore(r.score!)}/5 · {TIER_LABELS[tierOf(r.score!)]}</span>
                </li>))}
            </ul></>}
          {improve.length > 0 && <>
            <h3 className="mt-4 font-semibold text-bone">Axes de progression</h3>
            <ul aria-label="Axes de progression" className="mt-1 space-y-1 text-sm text-ash">
              {improve.map((r) => <li key={r.key}>{r.name} : {formatScore(r.score!)}/5, vise 4 pour un point fort</li>)}
            </ul></>}
          {outsideAxes.length > 0 && <>
            <h3 className="mt-4 font-semibold text-bone">Écartées de l’arsenal</h3>
            <p className="text-sm text-ash">Moyenne ≤ 3 et moins de 2 étoiles en préférence : ces techniques sont conservées mais écartées de l’arsenal, jamais proposées comme axes d’amélioration.</p>
            <ul aria-label="Écartées de l’arsenal" className="mt-1 space-y-1 text-sm text-ash">
              {outsideAxes.map((r) => <li key={r.key}>{r.name} : {formatScore(r.score!)}/5</li>)}
            </ul></>}
          {cell.references.some((r) => r.score == null) && <>
            <h3 className="mt-4 font-semibold text-bone">Techniques non évaluées</h3>
            <ul aria-label="Techniques non évaluées" className="mt-1 space-y-1 text-sm">
              {cell.references.filter((r) => r.score == null).map((r) => (
                <li key={r.reference.id} className="border-t border-line pt-1">{r.reference.name}{r.reference.fundamental === false ? ' (complémentaire)' : ''} <span className="text-ash">· {r.state === 'incomplet'
                  ? `manque : ${r.missing.join(', ')}` : 'aucune de tes techniques reliée'}</span></li>))}
            </ul>
            <Link to="/correspondances" className="mt-2 inline-block text-sm text-gold-light underline">Relier une de mes techniques au référentiel →</Link></>}
          {cellRows.length > 0 && <div className="mt-4">
            <h3 className="font-semibold text-bone">Noter les techniques de la cellule</h3>
            <p className="text-sm text-ash">De 1 à 5 étoiles sur l’efficacité, la facilité et la préférence.</p>
            <CellTechniqueList rows={cellRows} onRate={(row, field, value) => void rateCell(row, field, value)} />
          </div>}
        </section>
      )}

      {axis && !techniques.loading && !assessments.loading && !assessments.error && (
        <section ref={axisRef} aria-label={axis.family} className="card scroll-mt-24 p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">{axis.family}</h2>
          <p className="text-sm text-ash">{axis.value == null ? 'Pas encore évaluée' : `${fr(axis.value)}/5`} · {axis.evaluated} technique{axis.evaluated > 1 ? 's' : ''} évaluée{axis.evaluated > 1 ? 's' : ''} sur {axis.total}</p>
          {axis.techniques.length ? <div className="mt-3">
            <AssessmentList key={`${axis.family}-${assessments.rows.length}`} filters={false} techniques={axis.techniques} assessments={persisted} save={save} />
          </div> : <p className="mt-3 text-sm text-ash">Aucune technique dans cette famille.</p>}
        </section>
      )}

      {ready && matrix.outside.length > 0 && (
        <section aria-label="Mes techniques hors référentiel" className="card p-4 sm:p-6">
          <h2 className="font-display text-2xl text-bone">Hors référentiel · {matrix.outside.length}</h2>
          <p className="text-sm text-ash">Ces techniques ne comptent pas encore dans la matrice : relie-les à une fiche du référentiel.</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">{matrix.outside.map((t) => <li key={t.id}><Link to={`/capsule/${t.id}`} className="block rounded-xl border border-line px-2 py-1 text-bone hover:text-gold-light">{t.name}</Link></li>)}</ul>
          <Link to="/correspondances" className="mt-3 inline-block text-sm font-semibold text-gold-light underline">Relier mes techniques au référentiel →</Link>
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
