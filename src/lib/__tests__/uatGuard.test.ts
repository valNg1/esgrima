import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { UAT_PROJECT_REF, uatTargetError } from '../uatGuard'

const UAT_URL = `https://${UAT_PROJECT_REF}.supabase.co`
const PROD_URL = 'https://tjcydtzgfojtdywnwkfb.supabase.co'

describe('uatTargetError — la branche UAT ne doit jamais atteindre PROD', () => {
  it('accepte l’URL du projet UAT', () => expect(uatTargetError(UAT_URL)).toBeNull())
  it('refuse l’URL PROD', () => expect(uatTargetError(PROD_URL)).toMatch(/UAT/))
  it('refuse une URL absente', () => expect(uatTargetError(undefined)).toMatch(/UAT/))
  it('refuse une URL vide', () => expect(uatTargetError('')).toMatch(/UAT/))
  it('refuse une URL qui contient la référence UAT ailleurs que dans le sous-domaine', () => {
    expect(uatTargetError(`${PROD_URL}/?x=${UAT_PROJECT_REF}`)).not.toBeNull()
    expect(uatTargetError(`https://${UAT_PROJECT_REF}.supabase.co.evil.example`)).not.toBeNull()
    expect(uatTargetError(`https://evil.example/${UAT_PROJECT_REF}.supabase.co`)).not.toBeNull()
  })
  it('refuse une URL invalide', () => expect(uatTargetError('pas une url')).not.toBeNull())
})

describe('scripts/guard-uat.mjs — le build de la branche échoue sans variables UAT', () => {
  const run = (env: Record<string, string>) => spawnSync('node', ['scripts/guard-uat.mjs'], { env: { PATH: process.env.PATH ?? '', ...env }, encoding: 'utf8' })
  it('branche uat-esg-0103 sans URL : échec', () => expect(run({ VERCEL_GIT_COMMIT_REF: 'uat-esg-0103' }).status).not.toBe(0))
  it('branche uat-esg-0103 avec URL PROD : échec', () => expect(run({ VERCEL_GIT_COMMIT_REF: 'uat-esg-0103', VITE_SUPABASE_URL: PROD_URL }).status).not.toBe(0))
  it('branche uat-esg-0103 avec URL UAT : succès', () => expect(run({ VERCEL_GIT_COMMIT_REF: 'uat-esg-0103', VITE_SUPABASE_URL: UAT_URL }).status).toBe(0))
  it('le contrôle vaut aussi hors Vercel quand VITE_ESG_TARGET=uat', () => {
    expect(run({ VITE_ESG_TARGET: 'uat', VITE_SUPABASE_URL: PROD_URL }).status).not.toBe(0)
  })
  it('autre branche (main) : aucun contrôle', () => expect(run({ VERCEL_GIT_COMMIT_REF: 'main', VITE_SUPABASE_URL: PROD_URL }).status).toBe(0))
})
