/* ESG-0102 v2 — commentaire personnalisé de progression (pré-revue PO du 12/12/2026) : uniquement des faits enregistrés
   (évaluations, Road to Black Belt du palier en cours, rythme d'entraînement mesuré, relevés mensuels réels). */
import { SHORT_LABELS, type MainFamily } from './families'
import { FAIXA, type MatrixBelt } from './matrix'
import { FAMILY_THRESHOLD } from './roadToBlackBelt'

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}`)
const plural = (n: number, s: string, p = `${s}s`) => `${n} ${n > 1 ? p : s}`

export function progressComment(i: {
  evaluated: number; fort: number; potentiel: number; faible: number
  training: { average: number | null; weeksCounted: number }
  stage: { belt: MatrixBelt; computable: boolean; families: { family: MainFamily; capital: number }[] } | null
  snapshots: { month: string; score: number }[]
}): string {
  if (!i.evaluated) return 'Note tes premières techniques dans Ma conquête technique : ton profil se construira à partir de tes évaluations.'
  const parts = [`${i.fort} technique${i.fort > 1 ? 's' : ''} maîtrisée${i.fort > 1 ? 's' : ''} sur ${i.evaluated} évaluée${i.evaluated > 1 ? 's' : ''}${i.potentiel ? `, ${i.potentiel} en potentiel à porter à 4` : ''}.`]
  if (i.stage?.computable) {
    const blocking = i.stage.families.filter((f) => f.capital < FAMILY_THRESHOLD).map((f) => SHORT_LABELS[f.family])
    if (blocking.length) parts.push(`${list(blocking)} ${blocking.length > 1 ? 'sont' : 'est'} sous 50 % et ${blocking.length > 1 ? 'freinent' : 'freine'} le palier ${FAIXA[i.stage.belt]} de Road to Black Belt.`)
  }
  if (i.training.average != null) parts.push(`Rythme : ${fr(i.training.average)} h par semaine en moyenne sur ${plural(i.training.weeksCounted, 'semaine')} complète${i.training.weeksCounted > 1 ? 's' : ''}.`)
  const s = [...i.snapshots].sort((x, y) => x.month.localeCompare(y.month))
  if (s.length >= 2) {
    const prev = s[s.length - 2], last = s[s.length - 1], delta = last.score - prev.score
    parts.push(`Road to Black Belt : ${delta >= 0 ? '+' : '−'}${fr(Math.abs(delta))} points depuis ${MONTHS[Number(prev.month.slice(5, 7)) - 1]} ${prev.month.slice(0, 4)}.`)
  }
  return parts.join(' ')
}
