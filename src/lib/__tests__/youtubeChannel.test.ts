// ARB-04 : identification d'une chaîne à partir de la saisie du pratiquant (sans clé API).
import { describe, it, expect } from 'vitest'
import { parseChannelInput, uploadsPlaylistId, isNewForFollower, dedupeVideos } from '../youtube/channel'

describe('parseChannelInput : nom, @handle ou URL', () => {
  it.each([
    ['@vincenguyenbjj', { kind: 'handle', value: '@vincenguyenbjj' }],
    ['vincenguyenbjj', { kind: 'search', value: 'vincenguyenbjj' }],
    ['https://www.youtube.com/@vincenguyenbjj', { kind: 'handle', value: '@vincenguyenbjj' }],
    ['https://youtube.com/@vincenguyenbjj/videos', { kind: 'handle', value: '@vincenguyenbjj' }],
    ['youtube.com/@Vince.Nguyen-BJJ', { kind: 'handle', value: '@Vince.Nguyen-BJJ' }],
    ['https://m.youtube.com/channel/UC1234567890abcdefghijkl', { kind: 'id', value: 'UC1234567890abcdefghijkl' }],
    ['UC1234567890abcdefghijkl', { kind: 'id', value: 'UC1234567890abcdefghijkl' }],
    ['https://www.youtube.com/c/GordonRyan', { kind: 'search', value: 'GordonRyan' }],
    ['https://www.youtube.com/user/GracieBreakdown', { kind: 'username', value: 'GracieBreakdown' }],
    ['  Vincent Nguyen BJJ  ', { kind: 'search', value: 'Vincent Nguyen BJJ' }],
  ])('%s', (input, expected) => {
    expect(parseChannelInput(input)).toEqual(expected)
  })
  it('vide, trop long ou domaine étranger : refusé', () => {
    expect(parseChannelInput('   ')).toBeNull()
    expect(parseChannelInput('x'.repeat(201))).toBeNull()
    expect(parseChannelInput('https://evil.example.com/@x')).toBeNull()
    expect(parseChannelInput('https://www.youtube.com/watch?v=abc')).toBeNull()
  })
})

describe('Synchronisation', () => {
  it('playlist des publications : UC… → UU…', () => {
    expect(uploadsPlaylistId('UC1234567890abcdefghijkl')).toBe('UU1234567890abcdefghijkl')
    expect(uploadsPlaylistId('XX123')).toBeNull()
  })
  it('nouveauté : uniquement les vidéos publiées après l’abonnement (pas de rafale au premier abonnement)', () => {
    expect(isNewForFollower('2026-12-08T10:00:00Z', '2026-12-07T18:00:00Z')).toBe(true)
    expect(isNewForFollower('2026-12-01T10:00:00Z', '2026-12-07T18:00:00Z')).toBe(false)
    expect(isNewForFollower('2026-12-07T18:00:00Z', '2026-12-07T18:00:00Z')).toBe(false)
  })
  it('déduplication par identifiant YouTube, la version la plus récente gagne', () => {
    const v = dedupeVideos([
      { video_id: 'a', title: 'A1', fetched_at: '2026-12-07T10:00:00Z' },
      { video_id: 'b', title: 'B', fetched_at: '2026-12-07T10:00:00Z' },
      { video_id: 'a', title: 'A2', fetched_at: '2026-12-07T11:00:00Z' },
    ])
    expect(v.map((x) => [x.video_id, x.title])).toEqual([['a', 'A2'], ['b', 'B']])
  })
})
