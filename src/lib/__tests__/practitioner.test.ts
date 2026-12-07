import { describe, it, expect, vi, beforeEach } from 'vitest'

let rpcResult: { data: unknown; error: { message: string } | null } = { data: [], error: null }
const rpc = vi.fn(() => Promise.resolve(rpcResult))
vi.mock('../supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...(a as [])), auth: { getUser: () => Promise.resolve({ data: { user: { id: 'eleve' } } }) } } }))

import { mergeLinkedOwners, asPractitioner, resetPractitionerCache } from '../practitioner'

beforeEach(() => { rpc.mockClear(); resetPractitionerCache(); rpcResult = { data: [], error: null } })

describe('Comptes liés — même pratiquant (P0 07/12)', () => {
  const rows = [{ id: 'a', owner_id: 'admin' }, { id: 'b', owner_id: 'eleve' }, { id: 'c', owner_id: 'autre' }]
  it('les séances des comptes liés sont attribuées au compte connecté, sans copie ni perte', () => {
    expect(mergeLinkedOwners(rows, 'eleve', ['eleve', 'admin'])).toEqual([{ id: 'a', owner_id: 'eleve' }, { id: 'b', owner_id: 'eleve' }, { id: 'c', owner_id: 'autre' }])
  })
  it('aucun lien : lignes inchangées', () => {
    expect(mergeLinkedOwners(rows, 'eleve', ['eleve'])).toBe(rows)
  })
  it('asPractitioner interroge esg_linked_ids une seule fois et fusionne', async () => {
    rpcResult = { data: ['eleve', 'admin'], error: null }
    const r1 = await asPractitioner(rows)
    await asPractitioner(rows)
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(rpc).toHaveBeenCalledWith('esg_linked_ids')
    expect(r1.filter((r) => r.owner_id === 'eleve')).toHaveLength(2)
  })
  it('fonction absente ou en erreur : comportement actuel conservé', async () => {
    rpcResult = { data: null, error: { message: 'function not found' } }
    expect(await asPractitioner(rows)).toBe(rows)
  })
})
