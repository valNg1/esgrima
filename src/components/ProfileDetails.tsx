import { Link } from 'react-router-dom'
import DeclaredGrade from './DeclaredGrade'
import ProfileForces from './ProfileForces'
import ProfileStrengths from './ProfileStrengths'
import { FighterIdentity } from './FighterJourney'
import { useProgression } from '../hooks/useProgression'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { arsenalProgress, styleSummary } from '../lib/evaluation'
import { fighterStatus } from '../lib/fighterStatus'
import { buildMatrix, technicalLevel } from '../lib/matrix'
import { matrixCrossRefs } from '../lib/sharing'
import { oppositionStats } from '../lib/opposition'
import type { Belt } from '../lib/belts'
import type { SessionReport } from '../lib/sessionReport'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment } from '../types'

/* ESG-0102 v2 (pré-revue PO du 12/12/2026) : informations du profil déplacées de l'Accueil vers « Mon profil détaillé »,
   sans changement de règle (identité, grade déclaré, badges, forces déclarées, style, opposition). */
export default function ProfileDetails() {
  const p = useProgression()
  const assessments = useRows<TechniqueAssessment>('assessments')
  const references = useRows<ReferenceTechnique>('references', 'name')
  const crossRefs = useRows<CrossRef>('crossRefs')
  const profiles = useRows<{ belt: Belt | null }>('practitionerProfiles')
  const reports = useRows<SessionReport>('sessionReports', 'updated_at', false)
  const staff = useStaffIds()
  if (!p.member) return null
  const ready = !p.loading && !assessments.loading && !assessments.error
  const arsenal = arsenalProgress(assessments.rows, p.library ?? [])
  const status = fighterStatus(p.xp.training.minutes, arsenal.stripes)
  const matrix = buildMatrix({ references: references.rows, crossRefs: matrixCrossRefs(crossRefs.rows, p.member.user_id, staff), assessments: assessments.rows, techniques: p.library ?? [] })
  const level = references.rows.length ? technicalLevel(matrix.byBelt) : null
  const style = styleSummary(arsenal)
  const higher = oppositionStats(reports.rows.flatMap((r) => r.events)).higher
  return (
    <section aria-labelledby="profil-detaille" className="card p-4 sm:p-6">
      <h2 id="profil-detaille" className="font-display text-2xl text-bone">Mon profil détaillé</h2>
      {ready && !profiles.loading && <FighterIdentity declared={profiles.rows[0]?.belt ?? null} level={level} status={status.current.name} />}
      <DeclaredGrade />
      {!assessments.loading && <ProfileForces forces={arsenal.badges} promising={arsenal.incomplete} error={assessments.error} />}
      <ProfileStrengths />
      {ready && arsenal.incomplete.length > 0 && <p data-testid="profile-incomplete" className="mt-3 text-sm text-ash">
        <Link to="/bagage" className="text-gold-light">{arsenal.incomplete.length} technique{arsenal.incomplete.length > 1 ? 's' : ''} à compléter</Link> sur les trois axes pour décider badge ou renforcement.</p>}
      {!assessments.loading && <details data-testid="profile-style" className="mt-3 text-sm text-ash">
        <summary className="cursor-pointer">Mon style de combat{style.strong.length ? ` · ${style.strong[0].family}` : ''}</summary>
        <ul className="mt-1 space-y-1">
          <li><strong>Familles de mes badges :</strong> {assessments.error ? 'notes indisponibles.' : style.strong.length ? style.strong.map((s) => `${s.family} · ${s.count}`).join(', ') : 'aucun badge pour l’instant.'}</li>
          {style.weak.length > 0 && <li><strong>À travailler :</strong> {style.weak.map((s) => `${s.family} · ${s.count}`).join(', ')}</li>}
        </ul>
      </details>}
      {higher.counted > 0 && <p className="mt-2 text-sm text-gold-light">Contre plus gradés : {higher.successes}/{higher.attempts} réussites · {Math.round(higher.successes / higher.attempts * 100)} %</p>}
    </section>
  )
}
