import { describe, it, expect } from 'vitest'
import { classifyUrl, classifyFile, storagePath, resourcesOf, attachableResources, resourceLabel, MAX_FILE_BYTES } from '../resourceLibrary'
import { resource } from '../../test/fixtures'

describe('classifyUrl', () => {
  it('distingue YouTube et lien, refuse le reste', () => {
    expect(classifyUrl('https://youtu.be/abcdEFGH123')).toBe('youtube')
    expect(classifyUrl(' https://www.bjjheroes.com/x ')).toBe('link')
    expect(classifyUrl('javascript:alert(1)')).toBeNull()
    expect(classifyUrl('')).toBeNull()
  })
})

describe('classifyFile', () => {
  const f = (type: string, size = 1000, name = 'a') => ({ type, size, name })
  it('photos et PDF acceptés', () => {
    expect(classifyFile(f('image/jpeg'))).toEqual({ kind: 'photo' })
    expect(classifyFile(f('image/heic'))).toEqual({ kind: 'photo' })
    expect(classifyFile(f('application/pdf'))).toEqual({ kind: 'pdf' })
  })
  it('notes texte lues comme note', () => {
    expect(classifyFile(f('text/plain', 100, 'n.txt'))).toEqual({ kind: 'note' })
    expect(classifyFile(f('', 100, 'n.md'))).toEqual({ kind: 'note' })
  })
  it('vidéos refusées au profit d’un lien, taille max 10 Mo', () => {
    expect(classifyFile(f('video/mp4'))).toEqual({ error: expect.stringMatching(/lien/i) })
    expect(classifyFile(f('image/png', MAX_FILE_BYTES + 1))).toEqual({ error: expect.stringMatching(/10 Mo/) })
    expect(classifyFile(f('application/zip'))).toEqual({ error: expect.stringMatching(/photo, PDF ou note/i) })
  })
})

describe('storagePath', () => {
  it('range sous le dossier de l’utilisateur et nettoie le nom', () => {
    expect(storagePath('u-1', 'Ma photo (été) #1.JPG', 'abc')).toBe('u-1/abc-ma-photo-ete-1.jpg')
  })
})

describe('resourcesOf / attachableResources', () => {
  const res = [resource({ id: 'r1', created_at: '2026-12-01T00:00:00Z' }), resource({ id: 'r2', created_at: '2026-12-03T00:00:00Z' }), resource({ id: 'r3' })]
  const links = [{ resource_id: 'r1', technique_id: 't', owner_id: 'u1', created_at: '' }, { resource_id: 'r2', technique_id: 't', owner_id: 'u1', created_at: '' }, { resource_id: 'r2', technique_id: 'k', owner_id: 'u1', created_at: '' }]
  it('liste les ressources d’une capsule, plus récente d’abord', () => {
    expect(resourcesOf('t', res, links).map((r) => r.id)).toEqual(['r2', 'r1'])
  })
  it('propose les ressources non encore liées à la capsule (partage sans duplication)', () => {
    expect(attachableResources('k', res, links).map((r) => r.id).sort()).toEqual(['r1', 'r3'])
  })
})

describe('resourceLabel', () => {
  it('titre ou repli lisible', () => {
    expect(resourceLabel(resource({ id: 'a', title: 'Démo' }))).toBe('Démo')
    expect(resourceLabel(resource({ id: 'a', url: 'https://www.bjjheroes.com/x' }))).toBe('bjjheroes.com')
    expect(resourceLabel(resource({ id: 'a', kind: 'note', url: null, note_text: 'Penser à garder les coudes serrés pendant le passage' }))).toBe('Penser à garder les coudes serrés…')
    expect(resourceLabel(resource({ id: 'a', kind: 'photo', url: null, storage_path: 'u/abc-photo.jpg' }))).toBe('photo.jpg')
  })
})

describe('extractUrl — ESG-011 (liens partagés depuis un téléphone)', () => {
  it('extrait le lien d’un texte de partage', async () => {
    const { extractUrl } = await import('../resourceLibrary')
    expect(extractUrl('Kimura from side control 🔥 https://youtu.be/abcdEFGH123?si=XyZ via @YouTube')).toBe('https://youtu.be/abcdEFGH123?si=XyZ')
    expect(extractUrl('  https://www.youtube.com/watch?v=abcdEFGH123  ')).toBe('https://www.youtube.com/watch?v=abcdEFGH123')
  })
  it('ajoute https:// quand il manque', async () => {
    const { extractUrl } = await import('../resourceLibrary')
    expect(extractUrl('youtu.be/abcdEFGH123')).toBe('https://youtu.be/abcdEFGH123')
    expect(extractUrl('www.bjjheroes.com/techniques/kimura')).toBe('https://www.bjjheroes.com/techniques/kimura')
  })
  it('retire la ponctuation finale et refuse un texte sans lien', async () => {
    const { extractUrl } = await import('../resourceLibrary')
    expect(extractUrl('Regarde ça : https://youtu.be/abcdEFGH123).')).toBe('https://youtu.be/abcdEFGH123')
    expect(extractUrl('pas de lien ici')).toBeNull()
    expect(extractUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('classifyUrl — vidéos Facebook et Instagram', () => {
  it('une vidéo intégrable (YouTube, Facebook, Instagram) est classée comme vidéo, un autre site comme lien', () => {
    expect(classifyUrl('https://www.instagram.com/reel/AbC123/')).toBe('youtube')
    expect(classifyUrl('https://www.facebook.com/watch/?v=42424242')).toBe('youtube')
    expect(classifyUrl('https://www.facebook.com/infinitycombat')).toBe('link')
  })
})
