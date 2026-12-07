import { describe, it, expect, vi, beforeEach } from 'vitest'

const calls: { table?: string; ops: unknown[][] } = { ops: [] }
let result: { data: unknown; error: { message: string } | null } = { data: [], error: null }

function builder() {
  const b: Record<string, unknown> = {}
  for (const m of ['select', 'insert', 'update', 'upsert', 'delete', 'eq', 'order', 'single', 'maybeSingle']) {
    b[m] = (...args: unknown[]) => {
      calls.ops.push([m, ...args])
      return b
    }
  }
  b.then = (res: (v: unknown) => unknown) => Promise.resolve(result).then(res)
  return b
}

vi.mock('../supabase', () => ({
  supabase: {
    from: (t: string) => {
      calls.table = t
      return builder()
    },
    storage: {
      from: (bucket: string) => ({
        upload: (path: string, file: unknown, opts: unknown) => { calls.ops.push(['upload', bucket, path, opts]); return Promise.resolve(result) },
        remove: (paths: string[]) => { calls.ops.push(['remove', bucket, paths]); return Promise.resolve(result) },
        createSignedUrl: (path: string, ttl: number) => { calls.ops.push(['sign', bucket, path, ttl]); return Promise.resolve(result) },
      }),
    },
    rpc: (fn: string, args: unknown) => {
      calls.ops.push(['rpc', fn, args])
      return Promise.resolve(result)
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
  },
}))

vi.mock('../practitioner', () => ({ asPractitioner: (r: unknown) => Promise.resolve(r) }))

import { saveAssessment, listRows, insertRow, updateRow, deleteRow, insertRows, fetchMyMember, upsertMember, TABLES, uploadFile, removeFile, signedFileUrl, deleteWhere, saveWeeklyHours } from '../api'

beforeEach(() => {
  calls.ops = []
  calls.table = undefined
  result = { data: [], error: null }
})

describe('api', () => {
  it('utilise exclusivement des tables préfixées esg_', () => {
    expect(Object.values(TABLES).every((t) => t.startsWith('esg_'))).toBe(true)
  })
  it('listRows lit la table et applique le tri', async () => {
    result = { data: [{ id: '1' }], error: null }
    const rows = await listRows('techniques', { order: 'name', ascending: true })
    expect(calls.table).toBe('esg_techniques')
    expect(calls.ops).toContainEqual(['order', 'name', { ascending: true }])
    expect(rows).toEqual([{ id: '1' }])
  })
  it('propage les erreurs Supabase', async () => {
    result = { data: null, error: { message: 'RLS denied' } }
    await expect(listRows('sessions')).rejects.toThrow('RLS denied')
  })
  it('insertRow / updateRow / deleteRow ciblent la bonne ligne', async () => {
    result = { data: { id: 'x' }, error: null }
    await insertRow('lessons', { title: 'Cours' })
    expect(calls.ops[0]).toEqual(['insert', { title: 'Cours' }])
    calls.ops = []
    await updateRow('lessons', 'x', { status: 'donne' })
    expect(calls.ops).toContainEqual(['eq', 'id', 'x'])
    calls.ops = []
    result = { data: null, error: null }
    await deleteRow('lessons', 'x')
    expect(calls.ops).toContainEqual(['delete'])
    expect(calls.ops).toContainEqual(['eq', 'id', 'x'])
  })
  it('insertRows ignore une liste vide', async () => {
    expect(await insertRows('techniques', [])).toEqual([])
    expect(calls.table).toBeUndefined()
  })
  it('fetchMyMember renvoie null si non membre', async () => {
    result = { data: null, error: null }
    expect(await fetchMyMember()).toBeNull()
    expect(calls.table).toBe('esg_members')
  })
  it('upsertMember passe par la RPC sécurisée', async () => {
    result = { data: 'uid', error: null }
    await upsertMember('a@b.c', 'eleve', 'Bob')
    expect(calls.ops).toContainEqual(['rpc', 'esg_upsert_member', { p_email: 'a@b.c', p_role: 'eleve', p_display_name: 'Bob' }])
  })
})

describe('api — stockage et liens', () => {
  it('déclare les nouvelles tables esg_', () => {
    expect(TABLES.resources).toBe('esg_resources')
    expect(TABLES.resourceLinks).toBe('esg_resource_links')
    expect(TABLES.experiences).toBe('esg_experiences')
  })
  it('importe dans le bucket privé esgrima sans écraser', async () => {
    result = { data: { path: 'u/x.jpg' }, error: null }
    await uploadFile('u/x.jpg', new Blob(['x'], { type: 'image/jpeg' }))
    expect(calls.ops[0]).toEqual(['upload', 'esgrima', 'u/x.jpg', { upsert: false, contentType: 'image/jpeg' }])
  })
  it('génère une URL signée courte et propage les erreurs', async () => {
    result = { data: { signedUrl: 'https://s/x' }, error: null }
    expect(await signedFileUrl('u/x.jpg')).toBe('https://s/x')
    expect(calls.ops[0]).toEqual(['sign', 'esgrima', 'u/x.jpg', 3600])
    result = { data: null, error: { message: 'Object not found' } }
    await expect(signedFileUrl('u/y.jpg')).rejects.toThrow('Object not found')
  })
  it('supprime un fichier', async () => {
    result = { data: [], error: null }
    await removeFile('u/x.jpg')
    expect(calls.ops[0]).toEqual(['remove', 'esgrima', ['u/x.jpg']])
  })
  it('deleteWhere cible une clé composite (lien ressource ↔ capsule)', async () => {
    result = { data: null, error: null }
    await deleteWhere('resourceLinks', { resource_id: 'r', technique_id: 't' })
    expect(calls.table).toBe('esg_resource_links')
    expect(calls.ops).toEqual([['delete'], ['eq', 'resource_id', 'r'], ['eq', 'technique_id', 't']])
  })
})

describe('api — volume hebdomadaire', () => {
  it('upsert par semaine (modifiable a posteriori)', async () => {
    result = { data: null, error: null }
    await saveWeeklyHours('2026-11-23', 3.5)
    expect(calls.table).toBe('esg_weekly_volume')
    expect(calls.ops[0]).toEqual(['upsert', { week_start: '2026-11-23', hours: 3.5, updated_at: expect.any(String) }, { onConflict: 'owner_id,week_start' }])
  })
})


describe('ESG-0055 — saveAssessment', () => {
  it('écrit chaque note renseignée via la fonction atomique puis relit la ligne en base', async () => {
    result = { data: { technique_id: 'k', efficacy: 4, difficulty: 2, preference: 5 }, error: null }
    const r = await saveAssessment('k', { efficacy: 4, difficulty: 2, preference: 5 })
    const rpcs = calls.ops.filter((o) => o[0] === 'rpc').map((o) => o[2])
    expect(rpcs).toEqual([
      { p_technique: 'k', p_field: 'efficacy', p_value: 4 },
      { p_technique: 'k', p_field: 'difficulty', p_value: 2 },
      { p_technique: 'k', p_field: 'preference', p_value: 5 },
    ])
    expect(calls.table).toBe('esg_technique_assessments')
    expect(calls.ops).toContainEqual(['eq', 'technique_id', 'k'])
    expect(r).toEqual({ efficacy: 4, difficulty: 2, preference: 5 })
  })
  it('notes vides non envoyées ; erreur de la base propagée', async () => {
    result = { data: null, error: { message: 'permission denied' } }
    await expect(saveAssessment('k', { efficacy: 3, difficulty: null, preference: null })).rejects.toThrow('permission denied')
    expect(calls.ops.filter((o) => o[0] === 'rpc')).toHaveLength(1)
  })
  it('relecture sans notes : valeurs nulles renvoyées (la fiche ne confirme pas)', async () => {
    result = { data: {}, error: null }
    expect(await saveAssessment('k', { efficacy: 3 })).toEqual({ efficacy: null, difficulty: null, preference: null })
  })
})
