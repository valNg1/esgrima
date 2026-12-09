import { expect, it } from 'vitest'
import { fighterStatus } from './fighterStatus'
import { suggestedTechniques } from './reportSuggestions'

it('requires both thresholds and recomputes when stripes change', () => {
  expect(fighterStatus(450 * 60, 1).current.name).toBe('Contender')
  expect(fighterStatus(100 * 60, 5).current.name).toBe('Prospect')
  expect(fighterStatus(450 * 60, 6).current.name).toBe('Prelim')
  expect(fighterStatus(150000, 30).next).toBeUndefined()
})

it('matches only existing technique names as complete words and excludes already entered techniques', () => {
  const techniques = [{ id: 'a', name: 'Clé de bras' }, { id: 'b', name: 'Bras' }, { id: 'c', name: 'Tri' }]
  expect(suggestedTechniques('Clé de bras et triangle.', techniques, ['b']).map(item => item.id)).toEqual(['a'])
})

it('normalises accepted YouTube channel URLs and rejects another host', async () => {
  const { youtubeChannelPath } = await import('./channelLinks')
  expect(youtubeChannelPath('https://www.youtube.com/@Fighter/videos')).toBe('/@fighter')
  expect(youtubeChannelPath('@Fighter')).toBe('/@fighter')
  expect(youtubeChannelPath('https://example.com/@fighter')).toBeNull()
})
