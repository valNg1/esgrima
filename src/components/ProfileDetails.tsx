import { Link } from 'react-router-dom'
import DeclaredGrade from './DeclaredGrade'
import ProfileForces from './ProfileForces'
import ProfileStrengths from './ProfileStrengths'
import { FighterIdentity } from './FighterJourney'
import { useProgression } from '../hooks/useProgression'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { arsenalProgress, styleSummary } from '../lib/evaluation'
import { STATUS_LEVELS, fighterStatus } from '../lib/fighterStatus'
import ProfileAvatar from './ProfileAvatar'
import { buildMatrix, technicalLevel } from '../lib/matrix'
import { matrixCrossRefs } from '../lib/sharing'
import { oppositionStats } from '../lib/opposition'
import type { Belt } from '../lib/belts'
import type { SessionReport } from '../lib/sessionReport'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment, TrainingSession } from '../types'
import { personalArsenal } from '../lib/arsenal'
import { roadToBlackBelt } from '../lib/roadToBlackBelt'
import { trainingProfile } from '../lib/trainingProfile'
import { progressComment } from '../lib/progressComment'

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
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const snapshots = useRows<{ month: string; score: number }>('progressSnapshots', 'month')
  if (!p.member) return null
  const ready = !p.loading && !assessments.loading && !assessments.error
  const arsenal = arsenalProgress(assessments.rows, p.library ?? [])
  const status = fighterStatus(p.xp.training.minutes, arsenal.stripes)
  const matrix = buildMatrix({ references: references.rows, crossRefs: matrixCrossRefs(crossRefs.rows, p.member.user_id, staff), assessments: assessments.rows, techniques: p.library ?? [] })
  const level = references.rows.length ? technicalLevel(matrix.byBelt) : null
  const style = styleSummary(arsenal)
  const higher = oppositionStats(reports.rows.flatMap((r) => r.events)).higher
  const links = matrixCrossRefs(crossRefs.rows, p.member.user_id, staff)
  const groups = personalArsenal({ techniques: p.library ?? [], assessments: assessments.rows })
  const rtbb = roadToBlackBelt({ references: references.rows, crossRefs: links, techniques: p.library ?? [], assessments: assessments.rows })
  const commentReady = ready && !references.loading && !crossRefs.loading && !sessions.loading && !snapshots.loading
  const comment = commentReady ? progressComment({ evaluated: groups.evaluated, fort: groups.fort.length, potentiel: groups.potentiel.length, faible: groups.faible.length,
    training: trainingProfile({ sessions: sessions.rows, me: p.member.user_id, today: p.today }), stage: rtbb.currentStage,
    snapshots: snapshots.rows.map((x) => ({ month: x.month, score: Number(x.score) })) }) : null
  return (
    <section aria-labelledby="profil-detaille" className="card p-4 sm:p-6">
      <h2 id="profil-detaille" className="font-display text-2xl text-bone">Mon profil détaillé</h2>
      {ready && <ProfileAvatar statusIndex={STATUS_LEVELS.indexOf(status.current)} />}
      {comment && <p data-testid="profile-comment" className="mt-2 text-sm leading-relaxed text-bone">{comment}</p>}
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
