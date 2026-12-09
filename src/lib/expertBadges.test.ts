// FCT-16 inchangé : consolidation = réussites qualifiantes sur trois séances distinctes.
// Les badges et stripes relèvent désormais de l'Arsenal (lib/evaluation, arbitrage du 09/12).
import { expect, it } from 'vitest'
import { consolidatedTechniqueIds, latestSessionReports } from './expertBadges'
import type { ReportEvent, SessionReport } from './sessionReport'

const event = (id: string, extra: Partial<ReportEvent> = {}): ReportEvent => ({
  id, technique_id: 'a', context: 'opposition', outcome: 'success', relative_grade: 'equal', attempts: 1, successes: 1, ...extra,
})
const report = (session_id: string, events: ReportEvent[], revision = 1): SessionReport => ({ session_id, original_body: '', body: '', events, revision })

it('consolide après trois séances distinctes qualifiantes, pas avant', () => {
  expect(consolidatedTechniqueIds([report('s1', [event('1')]), report('s2', [event('2')])])).toEqual([])
  expect(consolidatedTechniqueIds([report('s1', [event('1')]), report('s2', [event('2')]), report('s3', [event('3')])])).toEqual(['a'])
})
it('ignore drill, grade inférieur, action subie et réussite non renseignée', () => {
  const bad = [event('1', { context: 'drill' }), event('2', { relative_grade: 'lower' }), event('3', { outcome: 'received' }), event('4', { successes: null })]
  expect(consolidatedTechniqueIds(bad.map((e, i) => report(`s${i}`, [e])))).toEqual([])
})
it('seule la dernière révision d’un compte rendu compte', () => {
  const reports = [report('s1', [event('1')], 1), report('s1', [], 2)]
  expect(latestSessionReports(reports)).toHaveLength(1)
  expect(latestSessionReports(reports)[0].revision).toBe(2)
})
