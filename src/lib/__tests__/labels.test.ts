import { describe, it, expect } from 'vitest'
import { giLabel, kindLabel } from '../labels'

describe('labels', () => {
  it('gi', () => {
    expect(giLabel(null)).toMatch(/non précisé/)
    expect(giLabel('nogi')).toBe('No-Gi')
  })
  it('type', () => {
    expect(kindLabel('enchainement')).toBe('Enchaînement')
    expect(kindLabel(null)).toBe('Technique')
  })
})
