import { describe, expect, it } from 'vitest'
import { BASEJJB_CORPUS, HISTORICAL_LINKS, AMBIGUOUS_CANDIDATES, GI_ONLY, POSITION_END_FROM_TITLE, COMPLEMENTARY, type CorpusEntry } from '../../data/basejjbCorpus'
import { MAIN_FAMILIES } from '../families'
import { buildImportPayload, canonicalName, corpusBreakdown, planReferenceImport, validateCorpus, type ExistingReference } from '../referenceImport'

const HISTORICAL: ExistingReference[] = [
  ['bb1fedb4-b3e1-4a40-aeba-ac381feb0fa2', 'Americana', ['Ude Garami', 'Keylock']],
  ['5df5bf57-218a-4082-b116-dc1acd777d05', 'Clock Choke', ['Relógio']],
  ['5a1bd4d0-5b7b-422a-b1e8-edcf4d9404a8', 'Dogfight', ['Dog fight']],
  ['eb797731-45bc-4801-bd27-40a57ad6b916', 'Double Under Pass', ['Double unders']],
  ['30f8d8d7-8702-449a-9317-b6de728b785a', 'Esgrima', ['Half Guard Underhook', 'Underhook']],
  ['6261397f-7c2a-4fc0-977a-575ac832db17', 'Juji Gatame', ['Armbar', 'Clé de bras', 'Chave de braço']],
  ['7e62e9b6-ecb2-47e7-892e-3440789ec702', 'Kimura', ['Ude Garami (inversé)', 'Double wristlock']],
  ['fdd35a90-cc67-4cd3-b720-5d2c2f76d0e8', 'Knee Shield', ['Z-Guard']],
  ['e5ddf313-1356-4d36-9603-9a37f11bf908', 'Old School Sweep', ['Old School']],
  ['45321cca-c12e-40f0-bea0-926a4308a72e', 'Omoplata', ['Ashi Sankaku Garami']],
  ['2330e156-f786-4ba9-9e0a-7b77a848ffbc', 'São Paulo Pass', ['Passagem São Paulo']],
  ['f8dd2abf-ba8a-45d4-a822-cebf2c1552f0', 'Side Control', ['100 kg', 'Cem quilos', 'Contrôle latéral']],
  ['b4199da6-ac3a-49c2-8ea6-cbf551ea9042', 'Triangle', ['Triangle Choke', 'Sankaku Jime', 'Triângulo']],
].map(([id, name, aliases]) => ({ id: id as string, name: name as string, aliases: aliases as string[], canonical_key: null, source_url: null }))

const plan = (existing: ExistingReference[]) => planReferenceImport(existing, BASEJJB_CORPUS, HISTORICAL_LINKS, AMBIGUOUS_CANDIDATES)

/** Simule l'état de la base après application d'un plan (inserts + liens), comme le ferait la fonction SQL. */
function applyPlan(existing: ExistingReference[]): ExistingReference[] {
  const p = plan(existing)
  const linked = existing.map((r) => {
    const link = p.links.find((l) => l.id === r.id)
    return link ? { ...r, canonical_key: link.entry.canonicalKey, source_url: link.entry.sourceUrl, aliases: [...r.aliases, link.entry.name] } : r
  })
  return [...linked, ...p.inserts.map((e, i) => ({ id: `new-${i}`, name: e.name, aliases: e.aliases, canonical_key: e.canonicalKey, source_url: e.sourceUrl }))]
}

describe('inventaire du corpus Base JJB', () => {
  it('compte 165 fiches : 151 techniques et 14 principes, conformément à la source', () => {
    expect(BASEJJB_CORPUS).toHaveLength(165)
    expect(BASEJJB_CORPUS.filter((e) => e.kind === 'technique')).toHaveLength(151)
    expect(BASEJJB_CORPUS.filter((e) => e.kind === 'principe')).toHaveLength(14)
  })
  it('distingue les principes par leur URL et ne leur attribue aucune famille technique', () => {
    for (const e of BASEJJB_CORPUS) {
      expect(e.sourceUrl.startsWith(e.kind === 'principe' ? 'https://basejjb.fr/principes/' : 'https://basejjb.fr/techniques/')).toBe(true)
      if (e.kind === 'principe') expect(e.family).toBeNull()
    }
  })
  it('classe chaque technique dans une des huit familles ESGRIMA, avec un grade et une étape valides', () => {
    for (const e of BASEJJB_CORPUS.filter((x) => x.kind === 'technique')) {
      expect(MAIN_FAMILIES).toContain(e.family)
      expect(['source', 'argumentee', 'arbitree']).toContain(e.familyStatus)
    }
    for (const e of BASEJJB_CORPUS) {
      expect(['blanche', 'bleue', 'violette', 'marron', 'noire']).toContain(e.belt)
      expect(e.step).toBeGreaterThanOrEqual(1)
      expect(e.step).toBeLessThanOrEqual(5)
      expect(e.description.trim().length).toBeGreaterThan(10)
    }
  })
  it('distingue famille issue de la rubrique source, famille argumentée et famille à arbitrer', () => {
    const crossface = BASEJJB_CORPUS.find((e) => e.canonicalKey === 'basejjb:techniques/crossface')
    expect(crossface).toMatchObject({ family: 'Contrôles et immobilisations', familyStatus: 'argumentee' })
    const ds = BASEJJB_CORPUS.find((e) => e.canonicalKey === 'basejjb:techniques/double-jambe')
    expect(ds).toMatchObject({ family: 'Combat debout', familyStatus: 'source' })
  })
  it('ne contient aucun doublon ni rejet', () => {
    expect(validateCorpus(BASEJJB_CORPUS)).toEqual({ duplicates: [], rejected: [] })
  })
})

describe('validateCorpus', () => {
  const base = BASEJJB_CORPUS[30]
  it('détecte les doublons par clé, URL ou nom normalisé', () => {
    const copy: CorpusEntry = { ...base, canonicalKey: 'basejjb:x', sourceUrl: 'https://basejjb.fr/techniques/x/', name: base.name.toUpperCase() }
    const sameUrl: CorpusEntry = { ...base, canonicalKey: 'basejjb:y', name: 'Tout autre nom' }
    expect(validateCorpus([base, base, copy, sameUrl]).duplicates.map((d) => d.reason)).toEqual(['clé', 'nom', 'url'])
  })
  it('rejette une source hors Base JJB ou un nom vide', () => {
    const { rejected } = validateCorpus([{ ...base, sourceUrl: 'https://example.org/x' }, { ...base, canonicalKey: 'k2', sourceUrl: 'https://basejjb.fr/techniques/y/', name: '  ' }])
    expect(rejected.map((r) => r.reason)).toEqual(['source invalide', 'nom vide'])
  })
})

describe('planReferenceImport', () => {
  it('normalise les noms (accents, casse, ponctuation)', () => {
    expect(canonicalName('  L’Américaine — CL ')).toBe('l americaine cl')
  })
  it('sur une base vide, prévoit l\'insertion des 165 fiches', () => {
    const p = plan([])
    expect(p.inserts).toHaveLength(165)
    expect(p.links).toHaveLength(0)
  })
  it('préserve les 13 fiches historiques : un seul rattachement explicite, aucune perte, aucune réécriture', () => {
    const before = structuredClone(HISTORICAL)
    const p = plan(HISTORICAL)
    expect(p.links.map((l) => [l.id, l.entry.canonicalKey])).toEqual([['e5ddf313-1356-4d36-9603-9a37f11bf908', 'basejjb:techniques/balayage-old-school']])
    expect(p.inserts).toHaveLength(164)
    expect(HISTORICAL).toEqual(before)
    expect(p.preserved).toHaveLength(13)
  })
  it('isole les rapprochements ambigus pour arbitrage sans fusionner', () => {
    const p = plan(HISTORICAL)
    expect(p.ambiguous).toHaveLength(10)
    expect(p.ambiguous.every((a) => a.ids.length > 0 && a.reason)).toBe(true)
    expect(p.links.some((l) => p.ambiguous.some((a) => a.entry.canonicalKey === l.entry.canonicalKey))).toBe(false)
  })
  it('détecte automatiquement une collision de nom ou d\'alias et la met en arbitrage', () => {
    const existing = [{ id: 'h1', name: 'Le sprawl', aliases: [], canonical_key: null, source_url: null }]
    const p = planReferenceImport(existing, BASEJJB_CORPUS, {}, {})
    expect(p.ambiguous.find((a) => a.entry.canonicalKey === 'basejjb:techniques/sprawl')?.ids).toEqual(['h1'])
  })
  it('est idempotent : un second import n\'insère ni ne rattache rien', () => {
    const afterFirst = applyPlan(HISTORICAL)
    expect(afterFirst).toHaveLength(13 + 164)
    const second = plan(afterFirst)
    expect(second.inserts).toHaveLength(0)
    expect(second.links).toHaveLength(0)
    expect(second.known).toHaveLength(165)
    expect(applyPlan(afterFirst)).toHaveLength(afterFirst.length)
  })
  it('reconnaît une fiche déjà importée par son URL source même sans clé canonique', () => {
    const e = BASEJJB_CORPUS[0]
    const p = planReferenceImport([{ id: 'x', name: 'Autre nom', aliases: [], canonical_key: null, source_url: e.sourceUrl }], [e], {}, {})
    expect(p.known.map((k) => k.id)).toEqual(['x'])
    expect(p.inserts).toHaveLength(0)
  })
})

describe('buildImportPayload et répartition', () => {
  it('transmet le rattachement historique et les candidats ambigus à la fonction d\'import', () => {
    const payload = buildImportPayload(plan(HISTORICAL))
    expect(payload).toHaveLength(165)
    expect(payload.find((r) => r.canonical_key === 'basejjb:techniques/balayage-old-school')?.link_reference_id).toBe('e5ddf313-1356-4d36-9603-9a37f11bf908')
    const kimura = payload.find((r) => r.canonical_key === 'basejjb:techniques/kimura-garde-fermee')
    expect(kimura).toMatchObject({ candidate_ids: ['7e62e9b6-ecb2-47e7-892e-3440789ec702'], link_reference_id: null })
    expect(payload.every((r) => r.source_label === 'Base JJB' && typeof r.fundamental === 'boolean')).toBe(true)
  })
  it('répartit les techniques par famille et par ceinture, principes à part', () => {
    const b = corpusBreakdown(BASEJJB_CORPUS)
    expect(b.principles).toBe(14)
    expect(Object.values(b.byFamily).reduce((s, n) => s + n, 0)).toBe(151)
    expect(Object.values(b.byBelt).reduce((s, n) => s + n, 0)).toBe(151)
    expect(b.byBelt.noire ?? 0).toBe(0)
  })
})

describe('ESG-0063 compléments du 10/12 (fiches individuelles Base JJB)', () => {
  it('renseigne Gi/No-Gi pour les 165 fiches depuis leur fiche source : 155 Gi + No-Gi, 10 Gi uniquement', () => {
    expect(BASEJJB_CORPUS.every((e) => e.gi && e.fieldSources.gi === 'fiche Base JJB')).toBe(true)
    expect(BASEJJB_CORPUS.filter((e) => e.gi === 'gi').map((e) => e.canonicalKey).sort()).toEqual([...GI_ONLY].sort())
    expect(BASEJJB_CORPUS.filter((e) => e.gi === 'both')).toHaveLength(155)
  })
  it('renseigne les positions d\'arrivée certaines : imposées par l\'intitulé ou par la définition d\'une soumission', () => {
    const fromTitle = BASEJJB_CORPUS.filter((e) => e.fieldSources.position_end === 'intitulé de la technique')
    expect(fromTitle.map((e) => e.canonicalKey).sort()).toEqual(Object.keys(POSITION_END_FROM_TITLE).sort())
    const subs = BASEJJB_CORPUS.filter((e) => e.sourceFamily === 'Soumissions')
    expect(subs.every((e) => e.positionEnd === 'Fin du combat (soumission)' && e.fieldSources.position_end === 'définition : soumission')).toBe(true)
    expect(BASEJJB_CORPUS.find((e) => e.canonicalKey === 'basejjb:techniques/passer-en-montee')?.positionEnd).toBe('Montée')
    expect(BASEJJB_CORPUS.find((e) => e.canonicalKey === 'basejjb:techniques/passage-genou-coupe')?.positionEnd).toBeNull()
  })
  it('classe fondamental / complémentaire de façon pédagogique, indépendamment du grade, avec provenance', () => {
    expect(BASEJJB_CORPUS.every((e) => typeof e.fundamental === 'boolean' && e.fieldSources.fundamental === 'classification pédagogique ESGRIMA')).toBe(true)
    expect(BASEJJB_CORPUS.filter((e) => e.fundamental === false).map((e) => e.canonicalKey).sort()).toEqual([...COMPLEMENTARY].map((k) => `basejjb:techniques/${k}`).sort())
    for (const belt of ['bleue'] as const) {
      const ofBelt = BASEJJB_CORPUS.filter((e) => e.belt === belt && e.kind === 'technique')
      expect(ofBelt.some((e) => e.fundamental) && ofBelt.some((e) => !e.fundamental)).toBe(true)
    }
    expect(BASEJJB_CORPUS.filter((e) => e.kind === 'principe').every((e) => e.fundamental)).toBe(true)
  })
  it('applique les arbitrages DT : 29 familles argumentées, 8 arbitrées, aucune en attente', () => {
    const indirect = BASEJJB_CORPUS.filter((e) => e.kind === 'technique' && e.familyStatus !== 'source')
    expect(indirect).toHaveLength(37)
    expect(indirect.filter((e) => e.familyStatus === 'argumentee')).toHaveLength(29)
    expect(indirect.filter((e) => e.familyStatus === 'arbitree')).toHaveLength(8)
    const fam = (k: string) => BASEJJB_CORPUS.find((e) => e.canonicalKey === `basejjb:techniques/${k}`)?.family
    expect(['single-leg-x', 'cinquante-cinquante'].map(fam)).toEqual(['Gardes', 'Gardes'])
    expect(['ushiro-ashi-garami', 'saddle', 'leg-knot'].map(fam)).toEqual(Array(3).fill('Contrôles et immobilisations'))
    expect(['arm-drag', 'duck-under', 'slide-by'].map(fam)).toEqual(Array(3).fill('Combat debout'))
  })
  it('les principes ne sont pas évaluables, les techniques le sont', () => {
    expect(BASEJJB_CORPUS.filter((e) => e.evaluable)).toHaveLength(151)
    expect(BASEJJB_CORPUS.filter((e) => e.kind === 'principe').every((e) => !e.evaluable)).toBe(true)
  })
  it('propose une résolution argumentée pour chacun des 10 rapprochements, arbitrage DT appliqué', () => {
    const all = Object.values(AMBIGUOUS_CANDIDATES)
    expect(all).toHaveLength(10)
    expect(all.filter((a) => a.proposal === 'meme_technique')).toHaveLength(7)
    expect(all.filter((a) => a.proposal === 'distinctes')).toHaveLength(3)
    expect(AMBIGUOUS_CANDIDATES['basejjb:techniques/demi-garde-sous-crochet'].argument).toMatch(/distinctes mais associées/i)
    expect(all.every((a) => a.argument.length > 20)).toBe(true)
  })
  it('transmet gi, position d\'arrivée, provenance et proposition à la fonction d\'import', () => {
    const payload = buildImportPayload(plan(HISTORICAL))
    expect(payload.find((r) => r.canonical_key === 'basejjb:techniques/garde-lasso')).toMatchObject({ gi: 'gi', field_sources: { gi: 'fiche Base JJB' } })
    expect(payload.find((r) => r.canonical_key === 'basejjb:techniques/prendre-le-dos')?.position_end).toBe('Contrôle du dos')
    expect(payload.find((r) => r.canonical_key === 'basejjb:techniques/kimura-garde-fermee')).toMatchObject({ proposed_status: 'meme_technique' })
  })
})
