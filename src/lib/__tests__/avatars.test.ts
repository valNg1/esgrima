import { describe, it, expect } from 'vitest'
import manifest from '../avatarManifest.json'
import { MORPHOTYPES, STATUS_KEYS, avatarFile, avatarUrl, isMorphotype, statusKeyAt } from '../avatars'
import { STATUS_LEVELS } from '../fighterStatus'

describe('avatars — 7 morphotypes × 6 statuts (ESG-0096)', () => {
  it('7 morphotypes et 6 statuts alignés sur les statuts Fighter réels', () => {
    expect(MORPHOTYPES.map((m) => m.id)).toEqual(['M1', 'M2', 'M3', 'M4', 'F1', 'F2', 'F3'])
    expect(STATUS_KEYS).toHaveLength(STATUS_LEVELS.length)
    STATUS_LEVELS.forEach((_, i) => expect(statusKeyAt(i)).toBe(STATUS_KEYS[i]))
  })
  it('les 42 associations correspondent exactement au manifeste du lot DT', () => {
    expect(manifest.assets).toHaveLength(42)
    const expected = MORPHOTYPES.flatMap((m) => STATUS_KEYS.map((s) => avatarFile(m.id, s))).sort()
    expect(expected).toEqual(manifest.assets.map((a) => a.file).sort())
    expect(new Set(expected).size).toBe(42)
  })
  it('chaque entrée du manifeste a un sha256 et une orientation', () => {
    for (const a of manifest.assets) { expect(a.sha256).toMatch(/^[0-9a-f]{64}$/); expect(a.orientation).not.toBe('') }
  })
  it('indice de statut hors bornes : repli sur le premier ou le dernier statut', () => {
    expect(statusKeyAt(-3)).toBe(STATUS_KEYS[0])
    expect(statusKeyAt(99)).toBe(STATUS_KEYS[STATUS_KEYS.length - 1])
  })
  it('isMorphotype refuse toute valeur inconnue ou vide', () => {
    expect(isMorphotype('M1')).toBe(true)
    for (const v of ['m1', 'M5', '', null, undefined, 3]) expect(isMorphotype(v)).toBe(false)
  })
  it('URL : base configurée sans slash final ; valeur invalide → null', () => {
    expect(avatarUrl('F2', 'champion', 'https://x.test/base/')).toBe('https://x.test/base/f2-champion.webp')
    expect(avatarUrl('Z9', 'champion', 'https://x.test')).toBeNull()
    expect(avatarUrl('M1', 'inconnu', 'https://x.test')).toBeNull()
  })
  it('base par défaut : stockage Supabase public du projet ciblé, sinon dossier local', () => {
    expect(avatarUrl('M1', 'contender', undefined, 'https://abc.supabase.co')).toBe('https://abc.supabase.co/storage/v1/object/public/esg-avatars/m1-contender.webp')
    expect(avatarUrl('M1', 'contender', undefined, '')).toBe('/avatars/m1-contender.webp')
  })
})
