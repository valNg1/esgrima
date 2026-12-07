// Non-régression P0 (revue PO du 07/12/2026) : entraînements importés en masse depuis Excel.
// Données reproduisant l'import réel : 21 séances importées + 1 séance saisie à la main = 3 510 min (58,5 h),
// chaque séance listant les capsules travaillées ce jour-là (technique_ids). Aucune expérience notée.
import { describe, it, expect } from 'vitest'
import { computeFighterXp } from '../fighterXp'
import { practiceDays } from '../practiceDates'
import { intensitySummary } from '../practice'
import { technicalBaggage } from '../baggage'
import { session, tech, experience } from '../../test/fixtures'

const ADMIN = 'admin'
const ELEVE = 'eleve'
const today = '2026-12-07'
const IMPORT: [string, number, number][] = [
  ['2026-09-22', 90, 1], ['2026-09-24', 90, 1], ['2026-10-02', 90, 1], ['2026-10-05', 90, 1], ['2026-10-08', 90, 1],
  ['2026-10-15', 90, 1], ['2026-10-22', 90, 1], ['2026-10-23', 90, 1], ['2026-10-29', 90, 1], ['2026-11-06', 360, 4],
  ['2026-11-10', 180, 2], ['2026-11-13', 360, 4], ['2026-11-16', 90, 1], ['2026-11-19', 90, 1], ['2026-11-22', 90, 1],
  ['2026-11-23', 90, 1], ['2026-11-24', 90, 1], ['2026-11-26', 270, 3], ['2026-11-27', 450, 5], ['2026-11-30', 180, 2],
  ['2026-12-03', 360, 4],
]
let n = 0
const techniques = Array.from({ length: 39 }, (_, i) => tech({ id: `t${i}`, name: `Capsule ${i}`, owner_id: ADMIN }))
const imported = IMPORT.map(([d, min, k], i) => session({ id: `imp${i}`, owner_id: ADMIN, session_date: d, duration_min: min, notes: 'Import Excel', technique_ids: Array.from({ length: k }, () => `t${n++}`) }))
const manual = session({ id: 'man', owner_id: ADMIN, session_date: '2026-12-05', duration_min: 90, technique_ids: ['t38', 't0'] })
const eleveSessions = [session({ id: 'e1', owner_id: ELEVE, session_date: '2026-09-28', duration_min: 90, technique_ids: ['t0'] }), session({ id: 'e2', owner_id: ELEVE, session_date: '2026-10-02', duration_min: 60, technique_ids: ['t0'] })]
const sessions = [...imported, manual, ...eleveSessions]
const experiences = [experience({ id: 'x', owner_id: ADMIN, technique_id: 't0', experienced_on: '2026-12-05', rating: 3 })]

describe('Import historique — heures personnelles', () => {
  it('compte Admin : 58,5 h, séances importées et manuelles traitées à l’identique', () => {
    const xp = computeFighterXp({ sessions, experiences, techniques, me: ADMIN, today })
    expect(xp.training.minutes).toBe(3510)
    expect(xp.training.sessions).toBe(22)
    expect(xp.training.xp).toBe(585)
  })
  it('compte Élève : ses seules 2,5 h, jamais celles de l’Admin', () => {
    expect(computeFighterXp({ sessions, experiences, techniques, me: ELEVE, today }).training.minutes).toBe(150)
  })
  it('Intensité : même total que l’accueil sur la saison', () => {
    expect(intensitySummary({ sessions, me: ADMIN, today }).season.hours).toBe(58.5)
  })
})

describe('Import historique — capsules pratiquées', () => {
  it('les capsules listées dans les séances importées sont pratiquées (source unique)', () => {
    const days = practiceDays({ sessions, experiences, techniques, me: ADMIN, today })
    expect(days.size).toBe(39)
    expect(days.get('t0')).toEqual(['2026-09-22', '2026-12-05'])
  })
  it('XP : 39 capsules pratiquées + 1 consolidation (t0 retravaillée le 05/12, t38 découverte ce jour-là), sans double comptage séance + expérience', () => {
    const xp = computeFighterXp({ sessions, experiences, techniques, me: ADMIN, today })
    expect(xp.capsules.count).toBe(39)
    expect(xp.historical).toEqual({ firstPractices: 39, consolidations: 1, xp: 790 })
    expect(xp.consolidations.count).toBe(0)
  })
  it('Bagage : capsules pratiquées distinguées des capsules évaluées', () => {
    const b = technicalBaggage({ techniques, experiences, sessions, me: ADMIN, today })
    expect(b.count).toBe(1)
    expect(b.practicedNotEvaluated).toHaveLength(38)
  })
  it('séances d’un autre membre et dates futures ignorées', () => {
    const future = session({ id: 'f', owner_id: ADMIN, session_date: '2027-01-10', duration_min: 600, technique_ids: ['t5'] })
    const days = practiceDays({ sessions: [...eleveSessions, future], experiences: [], techniques, me: ADMIN, today })
    expect(days.size).toBe(0)
  })
})
