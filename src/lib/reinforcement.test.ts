import { expect, it } from 'vitest'
import type { SessionReport } from './sessionReport'
import type { TechniqueAssessment } from '../types'
import { techniquesToStrengthen } from './reinforcement'
import { expertProgress } from './expertBadges'

function session(id: string, count: number): SessionReport {
  return { session_id: id, body: '', original_body: '', revision: 1,
    events: [{ id, technique_id: 'a', context: 'opposition', outcome: 'success',
      relative_grade: 'equal', attempts: count, successes: count }] }
}

it('exige quatre tentatives et une note d’efficacité admissible', () => {
  const score = [{ technique_id: 'a', efficacy: 3 }] as TechniqueAssessment[]
  const techniques = [{ id: 'a', name: 'A' }]
  expect(techniquesToStrengthen([session('1',3)],score,techniques)).toHaveLength(0)
  expect(techniquesToStrengthen([session('1',4)],score,techniques)[0].count).toBe(4)
  expect(techniquesToStrengthen([session('1',4)],[{...score[0],efficacy:4}],techniques)).toHaveLength(0)
})

it('compte les séances distinctes et préserve les signatures ex æquo', () => {
  const sessions = [session('1',4),session('2',3),session('3',3)]
  const duplicate = sessions[0]
  expect(expertProgress([duplicate,duplicate]).consolidatedIds).toEqual([])
  const other = { ...session('4',10), events: [{...session('4',10).events[0],technique_id:'b'}] }
  const progress = expertProgress([...sessions,other])
  expect(progress.consolidatedIds).toEqual(['a'])
  expect(progress.signatureIds).toEqual(['a','b'])
})
