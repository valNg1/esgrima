import { describe, it, expect } from 'vitest'
import { buildPlayActions, type PlayInput } from '../playActions'
import { action, giftEvent, lesson, session, tech, experience } from '../../test/fixtures'

const TODAY = '2026-12-06'
const base: PlayInput = { today: TODAY, me: 'u1', role: 'eleve', sessions: [], techniques: [], experiences: [], gifts: [], actions: [], lessons: [] }

describe('« À toi de jouer » — actions réelles uniquement', () => {
  it('aucune donnée : uniquement l’invitation à renseigner ses heures de la semaine', () => {
    const list = buildPlayActions(base)
    expect(list.map((a) => a.key)).toEqual(['hours-week'])
    expect(list[0].to).toBe('/journal?nouvelle=1')
  })
  it('séance non évaluée → lien direct vers la séance', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-04', rating: null })] })
    const a = list.find((x) => x.key === 'rate-session')!
    expect(a.to).toBe('/journal#seance-s1')
    expect(a.title).toMatch(/Évaluer ta séance/)
  })
  it('séance déjà évaluée : pas d’action ; séance d’un autre : ignorée', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-04', rating: 4 }), session({ id: 's2', session_date: '2026-12-04', rating: null, owner_id: 'autre' })] })
    expect(list.some((x) => x.key === 'rate-session')).toBe(false)
  })
  it('séance sans durée → renseigner ses heures sur cette séance', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4, duration_min: null })] })
    expect(list.find((x) => x.key === 'hours-session')?.to).toBe('/journal#seance-s1')
    expect(list.some((x) => x.key === 'hours-week')).toBe(false)
  })
  it('semaine renseignée : pas d’invitation à saisir les heures', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4, duration_min: 90 })] })
    expect(list.some((x) => x.key.startsWith('hours'))).toBe(false)
  })
  it('techniques à réviser, cadeaux non ouverts, tâches en attente', () => {
    const list = buildPlayActions({ ...base,
      sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4 })],
      techniques: [tech({ id: 'k', name: 'Kimura', owner_id: 'prof' })],
      experiences: [experience({ id: 'e', technique_id: 'k', rating: 2, experienced_on: '2026-12-01' })],
      gifts: [giftEvent({ id: 'g1', gift_id: 'x' }), giftEvent({ id: 'g2', gift_id: 'y', opened_at: '2026-12-05' }), giftEvent({ id: 'g3', gift_id: null })],
      actions: [action({ id: 'a1', title: 'Acheter un kimono' }), action({ id: 'a2', title: 'Fait', done: true }), action({ id: 'a3', title: 'Pas à moi', owner_id: 'autre' })],
    })
    expect(list.find((x) => x.key === 'review')).toMatchObject({ to: '/chief-of-staff', title: 'Réviser Kimura' })
    expect(list.find((x) => x.key === 'gifts')).toMatchObject({ to: '/presentes', title: '1 cadeau à ouvrir' })
    expect(list.find((x) => x.key === 'tasks')).toMatchObject({ to: '/chief-of-staff', title: 'Acheter un kimono' })
  })
  it('aucune action terminée n’apparaît', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4 })], actions: [action({ id: 'a2', title: 'Fait', done: true })], gifts: [giftEvent({ id: 'g', gift_id: 'x', opened_at: '2026-12-01' })] })
    expect(list).toEqual([])
  })
  it('staff : cours à préparer dans les 7 jours', () => {
    const list = buildPlayActions({ ...base, role: 'admin', sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4 })], lessons: [lesson({ id: 'l', title: 'Garde fermée', planned_date: '2026-12-09', status: 'preparation' })] })
    expect(list.find((x) => x.key === 'lesson')).toMatchObject({ to: '/cours', title: 'Préparer : Garde fermée' })
    const eleve = buildPlayActions({ ...base, sessions: [session({ id: 's1', session_date: '2026-12-02', rating: 4 })], lessons: [lesson({ id: 'l', title: 'Garde fermée', planned_date: '2026-12-09' })] })
    expect(eleve.some((x) => x.key === 'lesson')).toBe(false)
  })
  it('liste courte : 5 actions au maximum', () => {
    const many = Array.from({ length: 4 }, (_, i) => session({ id: `s${i}`, session_date: `2026-12-0${i + 1}`, rating: null, duration_min: null }))
    const list = buildPlayActions({ ...base, sessions: many, techniques: [tech({ id: 'k', name: 'K' })], gifts: [giftEvent({ id: 'g', gift_id: 'x' })], actions: [action({ id: 'a', title: 'T' })] })
    expect(list.length).toBeLessThanOrEqual(5)
  })
  it('séances anciennes (> 30 jours) non relancées', () => {
    const list = buildPlayActions({ ...base, sessions: [session({ id: 'old', session_date: '2026-10-01', rating: null, duration_min: null }), session({ id: 's1', session_date: '2026-12-02', rating: 4 })] })
    expect(list).toEqual([])
  })
})
