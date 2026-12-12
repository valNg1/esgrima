// ESG-0102 v2 — commentaire personnalisé de progression (pré-revue PO du 12/12/2026, section 1) : données réelles, aucun historique inventé.
import { describe, expect, it } from 'vitest'
import { progressComment } from '../progressComment'

const stage = (families: { family: string; capital: number }[]) => ({ belt: 'blanche' as const, computable: true, families: families.map((f) => ({ ...f, total: 1, evaluated: 1, incomplete: 0 })) })
const base = { evaluated: 55, fort: 27, potentiel: 17, faible: 6, training: { average: 3, weeksCounted: 4 }, stage: stage([{ family: 'Gardes', capital: 0 }, { family: 'Prises du dos', capital: 0 }, { family: 'Soumissions', capital: 0.6 }]), snapshots: [] as { month: string; score: number }[] }

describe('progressComment', () => {
  it('résume points forts, potentiel, familles bloquantes et rythme réel', () => {
    const c = progressComment(base as never)
    expect(c).toMatch(/27 techniques maîtrisées sur 55 évaluées/)
    expect(c).toMatch(/17 en potentiel/)
    expect(c).toMatch(/Gardes et Dos.*sous 50 %.*palier Faixa Branca/)
    expect(c).toMatch(/3 h par semaine en moyenne sur 4 semaines/)
  })
  it('débutant : invite à évaluer, sans rien inventer', () => {
    const c = progressComment({ ...base, evaluated: 0, fort: 0, potentiel: 0, faible: 0, training: { average: null, weeksCounted: 0 }, stage: null } as never)
    expect(c).toBe('Note tes premières techniques dans Ma conquête technique : ton profil se construira à partir de tes évaluations.')
  })
  it('évolution : seulement avec au moins deux relevés mensuels réels', () => {
    expect(progressComment(base as never)).not.toMatch(/depuis/)
    const c = progressComment({ ...base, snapshots: [{ month: '2026-11-01', score: 2 }, { month: '2026-12-01', score: 5.5 }] } as never)
    expect(c).toMatch(/\+3,5 points depuis nov\. 2026/)
  })
})
