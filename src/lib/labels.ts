import type { GiMode, TechniqueKind } from '../types'

export function giLabel(g: GiMode | null): string {
  return g === 'gi' ? 'Gi' : g === 'nogi' ? 'No-Gi' : g === 'both' ? 'Gi & No-Gi' : 'Gi/No-Gi non précisé'
}

export function kindLabel(k: TechniqueKind | null): string {
  return k ? { technique: 'Technique', variante: 'Variante', drill: 'Drill', enchainement: 'Enchaînement' }[k] : 'Technique'
}
