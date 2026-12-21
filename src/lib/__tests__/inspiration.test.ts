import { describe, it, expect } from 'vitest'
import { parseFighterLink, parseInspirationVideo, fighterLinkLabel } from '../inspiration'

describe('parseFighterLink', () => {
  it.each([
    ['@Rosierollz', { platform: 'youtube', channel_path: '/@rosierollz', profile_url: null }],
    ['https://www.youtube.com/@Rosierollz/videos', { platform: 'youtube', channel_path: '/@rosierollz', profile_url: null }],
    ['https://www.youtube.com/channel/UCabc_DEF-123', { platform: 'youtube', channel_path: '/channel/UCabc_DEF-123', profile_url: null }],
    ['https://www.instagram.com/rosierollz/', { platform: 'instagram', channel_path: null, profile_url: 'https://www.instagram.com/rosierollz/' }],
    ['https://instagram.com/rosie.rollz?igsh=abc', { platform: 'instagram', channel_path: null, profile_url: 'https://www.instagram.com/rosie.rollz/' }],
    ['instagram.com/rosierollz', { platform: 'instagram', channel_path: null, profile_url: 'https://www.instagram.com/rosierollz/' }],
    ['https://www.facebook.com/infinitycombat', { platform: 'facebook', channel_path: null, profile_url: 'https://www.facebook.com/infinitycombat' }],
    ['https://m.facebook.com/infinitycombat/?ref=x', { platform: 'facebook', channel_path: null, profile_url: 'https://www.facebook.com/infinitycombat' }],
    ['https://www.facebook.com/profile.php?id=100012345678', { platform: 'facebook', channel_path: null, profile_url: 'https://www.facebook.com/profile.php?id=100012345678' }],
  ])('accepte %s', (input, expected) => {
    expect(parseFighterLink(input)).toEqual(expected)
  })
  it.each([
    '', '   ', 'pas un lien', 'https://evil.com/rosie', 'https://www.instagram.com.evil.com/rosie/', 'https://www.instagram.com/',
    'https://www.instagram.com/p/AbC123/', 'https://www.instagram.com/reel/AbC123/', 'https://www.instagram.com/explore/',
    'https://www.facebook.com/', 'https://www.facebook.com/watch/?v=123456', 'https://www.facebook.com/reel/123456', 'https://www.facebook.com/groups/abc',
    'http://www.instagram.com/rosie/', 'javascript:alert(1)', 'https://www.instagram.com/' + 'a'.repeat(40) + '/',
  ])('refuse %s', (input) => {
    expect(parseFighterLink(input)).toBeNull()
  })
})

describe('parseInspirationVideo', () => {
  it('YouTube : identifiant inchangé, pas d’URL stockée', () => {
    expect(parseInspirationVideo('https://youtu.be/dQw4w9WgXcQ')).toEqual({ platform: 'youtube', video_id: 'dQw4w9WgXcQ', url: null })
  })
  it('Instagram : clé stable ig:<code> et URL canonique', () => {
    expect(parseInspirationVideo('https://www.instagram.com/reel/CxYz123/?igsh=a')).toEqual({ platform: 'instagram', video_id: 'ig:CxYz123', url: 'https://www.instagram.com/reel/CxYz123/' })
    expect(parseInspirationVideo('https://www.instagram.com/judoka.fr/reel/CxYz123/')?.video_id).toBe('ig:CxYz123')
  })
  it('Facebook : clé stable fb:<id> et URL canonique, un même id donne la même clé', () => {
    const a = parseInspirationVideo('https://www.facebook.com/watch/?v=123456789012345')
    const b = parseInspirationVideo('https://www.facebook.com/reel/123456789012345?mibextid=x')
    expect(a).toEqual({ platform: 'facebook', video_id: 'fb:123456789012345', url: 'https://www.facebook.com/watch/?v=123456789012345' })
    expect(b?.video_id).toBe(a?.video_id)
    expect(parseInspirationVideo('https://www.facebook.com/share/v/1AbCdEf/')?.video_id).toBe('fb:1AbCdEf')
    expect(parseInspirationVideo('https://www.facebook.com/infinitycombat/videos/987654321/')?.video_id).toBe('fb:987654321')
  })
  it.each(['', 'https://vimeo.com/1', 'https://www.facebook.com/infinitycombat', 'https://www.instagram.com/rosie/', 'javascript:alert(1)'])('refuse %s', (input) => {
    expect(parseInspirationVideo(input)).toBeNull()
  })
})

describe('fighterLinkLabel', () => {
  it('libellé du lien selon la plateforme', () => {
    expect(fighterLinkLabel('youtube')).toBe('Ouvrir la chaîne YouTube')
    expect(fighterLinkLabel('facebook')).toBe('Ouvrir la page Facebook')
    expect(fighterLinkLabel('instagram')).toBe('Ouvrir le profil Instagram')
  })
})
