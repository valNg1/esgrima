/* ESG-0062 — Inventaire du corpus Base JJB (https://basejjb.fr/techniques/, relevé du 10/12/2026 : 165 fiches, 151 techniques et 14 principes).
   Champs repris de la source : nom, URL, rubrique, ceinture, étape (E1 à E5) et position de départ.
   Famille ESGRIMA et description : rédaction originale ESGRIMA, jamais copiée de la source, à valider pédagogiquement.
   Compléments du 10/12/2026 (165 fiches individuelles lues une à une) : Gi/No-Gi relevé sur chaque fiche (champ structuré) ;
   ceinture, étape et type recoupés (0 écart). Position d'arrivée : absente des fiches, renseignée seulement quand l'intitulé l'impose.
   Fondamental/complémentaire : non indiqué par la source, laissé inconnu (arbitrage DT). */
import type { MainFamily } from '../lib/families'

export type Belt = 'blanche' | 'bleue' | 'violette' | 'marron' | 'noire'
export type CorpusKind = 'technique' | 'principe'
export type FamilyStatus = 'source' | 'argumentee' | 'arbitree' | 'a_valider'
export type Gi = 'gi' | 'nogi' | 'both'
export interface CorpusEntry {
  canonicalKey: string
  kind: CorpusKind
  name: string
  aliases: string[]
  sourceUrl: string
  sourceFamily: string
  belt: Belt | null
  step: number | null
  positionStart: string | null
  family: MainFamily | null
  familyStatus: FamilyStatus | null
  familyArgument: string | null
  description: string
  gi: Gi
  positionEnd: string | null
  fundamental: boolean
  evaluable: boolean
  fieldSources: Record<string, string>
}

export const CORPUS_SOURCE = { label: 'Base JJB', url: 'https://basejjb.fr/techniques/', announced: { techniques: 151, principles: 14 } } as const

const DIRECT: Record<string, MainFamily> = {
  Projections: 'Combat debout', 'Sorties et défenses': 'Évasions et défenses', Balayages: 'Renversements',
  'Passages de garde': 'Passages de garde', Soumissions: 'Soumissions',
}

type Raw = [path: string, name: string, belt: Belt, step: number, position: string | null, family: MainFamily | null, description: string, aliases?: string[]]

function build(sourceFamily: string, rows: Raw[]): CorpusEntry[] {
  return rows.map(([path, name, belt, step, position, family, description, aliases = []]) => {
    const kind: CorpusKind = path.startsWith('principes/') ? 'principe' : 'technique'
    const resolved = kind === 'principe' ? null : family
    const canonicalKey = `basejjb:${path}`
    const argument = FAMILY_ARGUMENTS[canonicalKey] ?? null
    const endFromTitle = POSITION_END_FROM_TITLE[canonicalKey] ?? null
    const positionEnd = endFromTitle ?? (sourceFamily === 'Soumissions' ? 'Fin du combat (soumission)' : null)
    const fundamental = kind === 'principe' || !COMPLEMENTARY.includes(path.replace('techniques/', ''))
    return {
      canonicalKey, kind, name, aliases, sourceUrl: `https://basejjb.fr/${path}/`, sourceFamily,
      belt, step, positionStart: position, family: resolved,
      familyStatus: resolved == null ? null : DIRECT[sourceFamily] === resolved ? 'source' : argument?.status ?? 'a_valider',
      familyArgument: resolved == null || DIRECT[sourceFamily] === resolved ? null : argument?.argument ?? null,
      description, gi: GI_ONLY.includes(canonicalKey) ? 'gi' : 'both', positionEnd, fundamental, evaluable: kind === 'technique',
      fieldSources: { gi: 'fiche Base JJB', fundamental: 'classification pédagogique ESGRIMA',
        ...(endFromTitle ? { position_end: 'intitulé de la technique' } : positionEnd ? { position_end: 'définition : soumission' } : {}) },
    }
  })
}

/** Fiches dont le bandeau indique « Gi » seul (prises de manche ou de revers). Les 155 autres indiquent « Gi + No-gi ». */
export const GI_ONLY = [
  'basejjb:techniques/casser-la-garde-araignee', 'basejjb:techniques/passer-la-garde-araignee', 'basejjb:techniques/casser-le-lasso',
  'basejjb:techniques/passer-le-lasso', 'basejjb:techniques/garde-araignee', 'basejjb:techniques/garde-lasso', 'basejjb:techniques/garde-lapel',
  'basejjb:techniques/garde-squid', 'basejjb:techniques/etranglement-croise-garde-fermee', 'basejjb:techniques/etranglement-croise-depuis-la-montee',
]

/** Classification pédagogique ESGRIMA (arbitrage DT du 10/12/2026 : indépendante du grade).
 *  Fondamental : socle commun de tout combattant quel que soit son style (survie, évasions, contrôles, gardes fermée, demi et papillon,
 *  passages de base, amenées au sol et soumissions de base). Complémentaire : spécialisation ou système de jeu (gardes à saisies de
 *  manche ou de revers, garde X et De La Riva, jambes emmêlées et clés de jambe autres que la cheville droite, projections de judo
 *  techniques, soumissions de spécialiste). À valider par le PO en recette. */
export const COMPLEMENTARY = [
  'high-crotch', 'koshi-guruma', 'de-ashi-barai', 'mat-return', 'seoi-nage', 'harai-goshi', 'fireman-carry', 'uchi-mata', 'suplex',
  'sortie-montee-fantome', 'sortie-montee-kip',
  'balayage-john-wayne', 'balayage-100', 'balayage-ballon', 'balayage-de-la-riva', 'balayage-waiter', 'balayage-tomahawk',
  'casser-la-garde-araignee', 'passer-la-garde-araignee', 'casser-le-lasso', 'passer-le-lasso', 'neutraliser-le-crochet-de-la-riva',
  'passer-la-de-la-riva', 'passage-shin-pin', 'passage-backstep', 'sortir-de-la-garde-x',
  'garde-araignee', 'garde-de-la-riva', 'garde-lasso', 'single-leg-x', 'garde-de-la-riva-inversee', 'garde-x', 'cinquante-cinquante',
  'garde-lapel', 'garde-squid', 'ushiro-ashi-garami', 'saddle', 'leg-knot',
  'cle-de-poignet', 'bulldog-choke', 'etranglement-nord-sud', 'can-opener', 'schultz-front-headlock', 'von-flue', 'ciseau-de-tete',
  'neck-crank', 'cravate-peruvienne', 'mir-lock', 'chaise-electrique', 'triangle-inverse', 'kneebar', 'gogoplata', 'bicep-slicer',
  'boston-crab', 'toe-hold', 'calf-slicer', 'heel-hook', 'twister',
]

/** Position d'arrivée imposée par l'intitulé lui-même. Les soumissions finissent le combat par définition ; les autres restent inconnues. */
export const POSITION_END_FROM_TITLE: Record<string, string> = {
  'basejjb:techniques/passer-en-montee': 'Montée',
  'basejjb:techniques/placer-genou-sur-le-ventre': 'Genou sur le ventre',
  'basejjb:techniques/prendre-le-dos': 'Contrôle du dos',
  'basejjb:techniques/tirer-la-garde': 'Garde',
  'basejjb:techniques/sortie-montee-vers-la-tortue': 'Tortue',
  'basejjb:techniques/remise-en-garde-depuis-la-tortue': 'Garde',
}

const ARG = (status: 'argumentee' | 'arbitree', argument: string) => ({ status, argument })
const STAND = 'Rubrique source « Fondamentaux » ; fiche classée Debout, travail de saisie ou de déplacement avant l\'amenée au sol : Combat debout.'
const GUARD = 'Rubrique source « Contrôles » ; position de garde ouverte travaillée du dessous (fiche : La garde ouverte) : Gardes.'
const TOP = 'Rubrique source « Contrôles » ; immobilisation tenue du dessus : Contrôles et immobilisations.'
const LEGS = 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d\'entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables.'
const BACK = 'Rubrique source « Transitions », fiche classée Debout : le mouvement sert autant à passer dans le dos qu\'à amener au sol. Combat debout ou Prises du dos étaient défendables.'
/** Classification argumentée des 37 familles qui ne découlent pas directement de la rubrique source. */
export const FAMILY_ARGUMENTS: Record<string, { status: 'argumentee' | 'arbitree'; argument: string }> = {
  ...Object.fromEntries(['changement-de-niveau', 'combat-de-mains', 'placer-sa-tete-debout', 'se-deplacer-debout', 'inside-tie', 'overhook', 'collar-tie',
    'pas-de-penetration', 'pummeling', 'russian-tie'].map((k) => [`basejjb:techniques/${k}`, ARG('argumentee', STAND)])),
  'basejjb:techniques/crossface': ARG('argumentee', 'Rubrique source « Fondamentaux » ; fiche « Le contrôle latéral », contrôle de la tête du dessus : Contrôles et immobilisations.'),
  ...Object.fromEntries(['stabiliser-le-controle-lateral', 'tenir-la-montee', 'kesa-gatame', 'nord-sud', 'kuzure-kesa-gatame'].map((k) => [`basejjb:techniques/${k}`, ARG('argumentee', TOP)])),
  'basejjb:techniques/front-headlock': ARG('argumentee', 'Rubrique source « Contrôles » ; contrôle de la tête par l\'avant d\'un adversaire en appui, du dessus : Contrôles et immobilisations.'),
  ...Object.fromEntries(['garde-papillon', 'garde-araignee', 'garde-de-la-riva', 'garde-lasso', 'garde-de-la-riva-inversee', 'garde-x', 'garde-lapel', 'garde-squid']
    .map((k) => [`basejjb:techniques/${k}`, ARG('argumentee', GUARD)])),
  ...Object.fromEntries(['single-leg-x', 'cinquante-cinquante'].map((k) => [`basejjb:techniques/${k}`, ARG('arbitree', `${LEGS} Arbitrage DT du 10/12/2026 : Gardes.`)])),
  ...Object.fromEntries(['ushiro-ashi-garami', 'saddle', 'leg-knot'].map((k) => [`basejjb:techniques/${k}`, ARG('arbitree', `${LEGS} Arbitrage DT du 10/12/2026 : Contrôles et immobilisations.`)])),
  'basejjb:techniques/tirer-la-garde': ARG('argumentee', 'Rubrique source « Transitions » ; l\'action aboutit à une garde (position d\'arrivée imposée par l\'intitulé) : Gardes.'),
  'basejjb:techniques/passer-en-montee': ARG('argumentee', 'Rubrique source « Transitions » ; passage d\'une immobilisation à une autre (contrôle latéral vers montée) : Contrôles et immobilisations.'),
  'basejjb:techniques/placer-genou-sur-le-ventre': ARG('argumentee', 'Rubrique source « Transitions » ; aboutit à l\'immobilisation genou sur le ventre : Contrôles et immobilisations.'),
  'basejjb:techniques/prendre-le-dos': ARG('argumentee', 'Rubrique source « Transitions » ; aboutit au contrôle du dos (fiche « Le contrôle du dos ») : Prises du dos.'),
  ...Object.fromEntries(['arm-drag', 'duck-under', 'slide-by'].map((k) => [`basejjb:techniques/${k}`, ARG('arbitree', `${BACK} Arbitrage DT du 10/12/2026 : Combat debout lorsque la position de départ est debout (cas des trois fiches).`)])),
}

const D = 'Combat debout', G = 'Gardes', P = 'Passages de garde', R = 'Renversements', C = 'Contrôles et immobilisations'
const B = 'Prises du dos', E = 'Évasions et défenses', S = 'Soumissions'

export const BASEJJB_CORPUS: CorpusEntry[] = [
  ...build('Fondamentaux', [
    ['principes/objectif-par-position', 'À chaque position, son objectif', 'blanche', 1, null, null, 'Savoir ce que l\'on cherche dans chaque position avant d\'agir.'],
    ['principes/base-debout', 'La base debout', 'blanche', 1, 'Debout', null, 'Rester stable sur ses appuis pour ne pas être déséquilibré.'],
    ['principes/crevette', 'La crevette (hip escape)', 'blanche', 1, 'Contrôle latéral', null, 'Dégager les hanches au sol pour recréer de l\'espace.', ['Hip escape']],
    ['principes/posture-en-garde-fermee', 'La posture en garde fermée', 'blanche', 1, 'Garde fermée', null, 'Tenir le dos droit et les mains actives dans la garde adverse.'],
    ['principes/brise-chute', 'Le brise-chute (ukemi)', 'blanche', 1, 'Debout', null, 'Chuter sans se blesser en répartissant l\'impact.', ['Ukemi']],
    ['principes/releve-technique', 'Le relevé technique', 'blanche', 1, 'Debout', null, 'Se relever du sol en gardant distance et protection.'],
    ['principes/cadres', 'Les cadres (frames)', 'blanche', 1, 'Contrôle latéral', null, 'Bloquer l\'adversaire avec les os des bras et des jambes plutôt qu\'avec la force.', ['Frames']],
    ['principes/pression-du-haut', 'La pression du dessus', 'blanche', 2, 'Contrôle latéral', null, 'Peser sur l\'adversaire en plaçant son poids au bon endroit.'],
    ['principes/roulade-granby', 'La roulade Granby', 'blanche', 2, 'Tortue', null, 'Rouler sur les épaules pour remettre la garde face à l\'adversaire.'],
    ['techniques/changement-de-niveau', 'Le changement de niveau', 'blanche', 2, 'Debout', D, 'Baisser les hanches dos droit pour entrer sur les jambes.'],
    ['techniques/combat-de-mains', 'Le combat de mains', 'blanche', 2, 'Debout', D, 'Gagner la bataille des saisies avant d\'attaquer.'],
    ['principes/controle-des-poignets', 'Le contrôle des poignets', 'blanche', 2, 'Garde fermée', null, 'Neutraliser les mains adverses en tenant les poignets.'],
    ['principes/sous-crochet', 'Le sous-crochet (underhook)', 'blanche', 2, 'Demi-garde', null, 'Passer le bras sous l\'aisselle adverse pour diriger son corps.', ['Underhook']],
    ['techniques/placer-sa-tete-debout', 'Placer sa tête debout', 'blanche', 2, 'Debout', D, 'Utiliser la tête comme point d\'appui et de protection au corps à corps.'],
    ['techniques/se-deplacer-debout', 'Se déplacer debout', 'blanche', 2, 'Debout', D, 'Bouger sans croiser les pieds pour garder sa base.'],
    ['principes/casser-la-posture', 'Casser la posture', 'blanche', 3, 'Garde fermée', null, 'Tirer l\'adversaire vers soi pour l\'empêcher de se redresser.'],
    ['principes/angle-des-hanches', 'L\'angle des hanches', 'blanche', 3, 'Garde fermée', null, 'Se décaler sur le côté pour ouvrir les attaques depuis le dos.'],
    ['techniques/inside-tie', 'L\'inside tie', 'blanche', 3, 'Debout', D, 'Saisie à l\'intérieur du bras pour contrôler la distance.'],
    ['techniques/overhook', 'L\'overhook (whizzer)', 'blanche', 3, 'Debout', D, 'Enrouler le bras adverse par-dessus pour bloquer son entrée.', ['Whizzer']],
    ['techniques/collar-tie', 'Le collar tie', 'blanche', 3, 'Debout', D, 'Main sur la nuque pour diriger la tête de l\'adversaire.'],
    ['techniques/crossface', 'Le crossface', 'blanche', 3, 'Contrôle latéral', C, 'Barrer le visage avec l\'épaule pour l\'empêcher de se tourner.'],
    ['techniques/pas-de-penetration', 'Le pas de pénétration', 'blanche', 3, 'Debout', D, 'Avancer genou au sol sous le centre de gravité adverse.'],
    ['techniques/pummeling', 'Le pummeling', 'blanche', 3, 'Debout', D, 'Échanger les sous-crochets pour gagner la position intérieure.'],
    ['principes/passer-la-ligne-des-jambes', 'Passer la ligne des jambes', 'blanche', 3, null, null, 'Contourner les jambes adverses pour arriver au buste.'],
    ['techniques/russian-tie', 'Le russian tie', 'bleue', 1, 'Debout', D, 'Contrôler un bras à deux mains pour déséquilibrer ou prendre le dos.'],
  ]),
  ...build('Projections', [
    ['techniques/double-jambe', 'La double jambe', 'blanche', 4, 'Debout', D, 'Saisir les deux jambes et faire tomber en poussant.', ['Double leg']],
    ['techniques/simple-jambe', 'La simple jambe', 'blanche', 4, 'Debout', D, 'Isoler une jambe puis finir en déséquilibrant.', ['Single leg']],
    ['techniques/snap-down', 'Le snap-down', 'blanche', 4, 'Debout', D, 'Tirer la tête vers le bas pour mettre l\'adversaire à genoux.'],
    ['techniques/saisie-de-cheville', 'La saisie de cheville', 'blanche', 5, 'Debout', D, 'Attraper la cheville pendant que l\'adversaire est penché.', ['Ankle pick']],
    ['techniques/projection-body-lock', 'La projection en body lock', 'bleue', 1, 'Debout', D, 'Ceinturer le buste et faucher pour amener au sol.'],
    ['techniques/knee-tap', 'Le knee tap', 'bleue', 1, 'Debout', D, 'Bloquer le genou et pousser en diagonale.'],
    ['techniques/o-goshi', 'O-goshi', 'bleue', 1, 'Debout', D, 'Charger l\'adversaire sur la hanche et le faire basculer.'],
    ['techniques/koshi-guruma', 'Koshi-guruma', 'bleue', 2, 'Debout', D, 'Projection de hanche en enroulant la tête.'],
    ['techniques/ouchi-gari', 'Le croc-en-jambe intérieur (ouchi-gari)', 'bleue', 2, 'Debout', D, 'Faucher la jambe par l\'intérieur en poussant vers l\'arrière.', ['Ouchi-gari']],
    ['techniques/high-crotch', 'Le high crotch', 'bleue', 2, 'Debout', D, 'Entrée sur une jambe haute, tête à l\'extérieur.'],
    ['techniques/o-soto-gari', 'O-soto-gari', 'bleue', 2, 'Debout', D, 'Grand fauchage extérieur vers l\'arrière.'],
    ['techniques/de-ashi-barai', 'De-ashi-barai', 'bleue', 3, 'Debout', D, 'Balayer le pied avancé au moment où il se pose.'],
    ['techniques/mat-return', 'Le mat return', 'bleue', 3, 'Debout', D, 'Ramener au sol un adversaire qui se relève.'],
    ['techniques/seoi-nage', 'Seoi-nage', 'bleue', 3, 'Debout', D, 'Charger l\'adversaire sur le dos et le projeter par-dessus l\'épaule.'],
    ['techniques/harai-goshi', 'Harai-goshi', 'violette', 1, 'Debout', D, 'Projection de hanche avec balayage de la jambe.'],
    ['techniques/fireman-carry', 'Le fireman\'s carry', 'violette', 1, 'Debout', D, 'Passer sous l\'adversaire, le charger sur les épaules et le faire rouler.'],
    ['techniques/uchi-mata', 'Uchi-mata', 'violette', 2, 'Debout', D, 'Fauchage intérieur de la cuisse en pivotant.'],
    ['techniques/suplex', 'Le suplex', 'marron', 1, 'Debout', D, 'Soulever l\'adversaire ceinturé et le projeter en arrière.'],
  ]),
  ...build('Sorties et défenses', [
    ['techniques/sprawl', 'Le sprawl', 'blanche', 2, 'Debout', E, 'Reculer les jambes et peser pour stopper une entrée aux jambes.'],
    ['techniques/pont-et-roulade', 'Pont et roulade (bridge & roll)', 'blanche', 2, 'Montée', E, 'Bloquer bras et jambe puis ponter pour renverser la montée.', ['Upa', 'Bridge and roll']],
    ['techniques/sortie-de-controle-lateral', 'Sortir du contrôle latéral', 'blanche', 2, 'Contrôle latéral', E, 'Recréer de l\'espace pour remettre la garde.'],
    ['techniques/sortie-genou-sur-le-ventre', 'Sortir du genou sur le ventre', 'blanche', 2, 'Genou sur le ventre', E, 'Pousser le genou et pivoter pour échapper à la pression.'],
    ['techniques/sortie-kesa-gatame', 'Sortir du kesa-gatame', 'blanche', 2, 'Contrôle latéral', E, 'Dégager la tête et les hanches de l\'étreinte latérale.'],
    ['techniques/defendre-etranglement-arriere', 'Défendre l\'étranglement arrière', 'blanche', 3, 'Contrôle du dos', E, 'Protéger le cou et retirer le bras étrangleur.'],
    ['techniques/defendre-la-cle-de-bras', 'Défendre la clé de bras en garde fermée', 'blanche', 3, 'Garde fermée', E, 'Garder le coude serré et dégager le bras avant l\'extension.'],
    ['techniques/defendre-la-guillotine', 'Défendre la guillotine', 'blanche', 3, 'Debout', E, 'Protéger la gorge et passer du côté du bras étrangleur.'],
    ['techniques/defendre-le-triangle', 'Défendre le triangle', 'blanche', 3, 'Garde fermée', E, 'Garder la posture et sortir le bras piégé.'],
    ['techniques/remise-en-garde-depuis-la-tortue', 'Revenir en garde depuis la tortue', 'blanche', 3, 'Tortue', E, 'Rouler ou pivoter pour faire face avec les jambes.'],
    ['techniques/sortir-de-la-montee', 'Sortir de la montée', 'blanche', 3, 'Montée', E, 'Combiner pont et crevette pour remettre la garde.'],
    ['techniques/sortie-du-dos', 'Sortir du contrôle du dos', 'blanche', 4, 'Contrôle du dos', E, 'Glisser les épaules au sol et retirer les crochets.'],
    ['techniques/sortie-montee-genou-coude', 'Sortir de la montée genou-coude', 'blanche', 5, 'Montée', E, 'Fermer l\'espace genou-coude pour récupérer une jambe.', ['Elbow-knee escape']],
    ['techniques/downblock', 'Le downblock', 'bleue', 1, 'Debout', E, 'Bloquer l\'entrée aux jambes avec les avant-bras.'],
    ['techniques/sortie-montee-pied-traine', 'Sortir de la montée en traînant le pied', 'bleue', 1, 'Montée', E, 'Faire glisser un pied pour piéger une jambe et sortir.'],
    ['techniques/sortie-montee-haute', 'Sortir de la montée haute', 'bleue', 1, 'Montée', E, 'Pousser les hanches adverses vers le bas avant de s\'échapper.'],
    ['techniques/sortie-montee-vers-la-tortue', 'Passer en tortue depuis la montée', 'bleue', 2, 'Montée', E, 'Se retourner sous la montée pour rejoindre la tortue.'],
    ['techniques/sortie-montee-fantome', 'La sortie fantôme', 'violette', 2, 'Montée', E, 'Pivoter sous l\'adversaire pour lui passer sous le bras.', ['Ghost escape']],
    ['techniques/sortie-montee-kip', 'Le kip escape', 'violette', 3, 'Montée', E, 'Projeter les hanches pour faire décoller la montée.'],
  ]),
  ...build('Balayages', [
    ['techniques/demi-garde-sous-crochet', 'Prendre le sous-crochet en demi-garde', 'blanche', 3, 'Demi-garde', R, 'Gagner l\'underhook en demi-garde pour préparer le renversement.'],
    ['techniques/balayage-coup-de-hanche', 'Le balayage coup de hanche', 'blanche', 4, 'Garde fermée', R, 'S\'asseoir et pivoter en poussant de la hanche.', ['Hip bump sweep']],
    ['techniques/balayage-ciseau', 'Le balayage en ciseau', 'blanche', 4, 'Garde fermée', R, 'Couper les appuis avec les jambes en ciseau.', ['Scissor sweep']],
    ['techniques/balayage-old-school', 'Le balayage old school', 'blanche', 5, 'Demi-garde', R, 'Renverser depuis la demi-garde en bloquant la cheville.', ['Old school sweep']],
    ['techniques/balayage-papillon', 'Le balayage papillon', 'blanche', 5, 'Garde ouverte', R, 'Soulever avec un crochet papillon en basculant de côté.', ['Butterfly sweep']],
    ['techniques/balayage-pendule', 'Le balayage pendule', 'blanche', 5, 'Garde fermée', R, 'Balancer la jambe pour faire tourner l\'adversaire.', ['Flower sweep']],
    ['techniques/balayage-bucheron', 'Le balayage bûcheron', 'bleue', 1, 'Garde fermée', R, 'Renverser un adversaire debout en bloquant ses chevilles.', ['Lumberjack sweep']],
    ['techniques/balayage-john-wayne', 'Le balayage John Wayne', 'bleue', 1, 'Demi-garde', R, 'Renverser en piégeant bras et jambe d\'un même côté.'],
    ['techniques/balayage-saisie-du-pied', 'Le balayage saisie du pied', 'bleue', 1, 'Demi-garde', R, 'Attraper le pied adverse pour le faire basculer.'],
    ['techniques/balayage-saisie-du-talon', 'Le balayage saisie du talon', 'bleue', 1, 'Garde ouverte', R, 'Tirer le talon et pousser la hanche pour faire chuter.'],
    ['techniques/balayage-tripode', 'Le balayage tripode', 'bleue', 1, 'Garde ouverte', R, 'Pied sur la hanche, crochet derrière la cheville, poussée.', ['Tripod sweep']],
    ['techniques/balayage-100', 'Le balayage 100 %', 'bleue', 2, 'Garde fermée', R, 'Renversement à haut rendement depuis la garde fermée.'],
    ['techniques/balayage-ballon', 'Le balayage ballon', 'bleue', 3, 'Garde fermée', R, 'Soulever l\'adversaire avec les pieds et le faire passer par-dessus.', ['Balloon sweep']],
    ['techniques/balayage-de-la-riva', 'Le balayage De La Riva', 'bleue', 3, 'Garde ouverte', R, 'Utiliser le crochet De La Riva pour déséquilibrer.'],
    ['techniques/balayage-waiter', 'Le balayage waiter', 'bleue', 3, 'Demi-garde', R, 'Soulever la jambe adverse comme un plateau pour renverser.'],
    ['techniques/balayage-omoplata', 'Le balayage omoplata', 'bleue', 5, 'Garde fermée', R, 'Renverser l\'adversaire qui défend l\'omoplata.'],
    ['techniques/balayage-tomahawk', 'Le balayage tomahawk', 'violette', 1, 'Garde ouverte', R, 'Renversement dynamique en contrôlant la jambe adverse.'],
  ]),
  ...build('Passages de garde', [
    ['techniques/ouvrir-la-garde-fermee', 'Ouvrir la garde fermée', 'blanche', 3, 'Garde fermée', P, 'Écarter les genoux adverses pour défaire le croisement.'],
    ['techniques/passage-genou-coupe', 'Passage genou coupé (knee cut)', 'blanche', 4, 'Demi-garde', P, 'Faire glisser le genou en travers de la cuisse.', ['Knee cut', 'Knee slice']],
    ['techniques/passage-toreando', 'Passage toreando', 'blanche', 4, 'Garde ouverte', P, 'Écarter les jambes et contourner en tournant.', ['Toreando']],
    ['techniques/passer-la-demi-garde', 'Passer la demi-garde', 'blanche', 4, 'Demi-garde', P, 'Libérer la jambe prise pour arriver sur le côté.'],
    ['techniques/ouvrir-la-garde-debout', 'Ouvrir la garde fermée debout', 'blanche', 5, 'Garde fermée', P, 'Se relever pour faire céder le croisement des jambes.'],
    ['techniques/passage-x', 'Le X-pass', 'bleue', 1, 'Garde ouverte', P, 'Pas croisé rapide pour contourner les jambes.'],
    ['techniques/liberer-le-genou-demi-garde', 'Libérer sa jambe en demi-garde', 'bleue', 1, 'Demi-garde', P, 'Extraire le genou du piège des jambes adverses.'],
    ['techniques/ouvrir-la-garde-aux-coudes', 'Ouvrir la garde avec les coudes', 'bleue', 1, 'Garde fermée', P, 'Écarter les cuisses en appuyant avec les coudes.'],
    ['techniques/passer-la-garde-papillon', 'Passer la garde papillon', 'bleue', 1, 'Garde ouverte', P, 'Neutraliser les crochets papillon avant de contourner.'],
    ['techniques/casser-la-garde-araignee', 'Casser les prises de la garde araignée', 'bleue', 2, 'Garde ouverte', P, 'Défaire les saisies de manches de la garde araignée.'],
    ['techniques/passage-leg-drag', 'Le leg drag', 'bleue', 2, 'Garde ouverte', P, 'Tirer les jambes de côté pour passer sur le flanc.'],
    ['techniques/passage-body-lock', 'Le passage body lock', 'bleue', 2, 'Garde ouverte', P, 'Ceinturer les hanches pour écraser la garde.'],
    ['techniques/passage-tripode', 'Le passage tripode', 'bleue', 2, 'Garde ouverte', P, 'Passage en appui sur trois points pour contourner.'],
    ['techniques/passage-smash', 'Le smash pass', 'bleue', 2, 'Demi-garde', P, 'Plaquer les jambes de côté et passer par-dessus.'],
    ['techniques/passer-la-garde-araignee', 'Passer la garde araignée', 'bleue', 2, 'Garde ouverte', P, 'Contourner la garde araignée une fois les prises défaites.'],
    ['techniques/casser-le-lasso', 'Casser la garde lasso', 'bleue', 3, 'Garde ouverte', P, 'Libérer le bras enroulé par la jambe adverse.'],
    ['techniques/passage-tisse', 'Le passage tissé (weave pass)', 'bleue', 3, 'Demi-garde', P, 'Passer un bras entre les jambes pour les contrôler.', ['Weave pass']],
    ['techniques/passage-shin-pin', 'Le shin pin', 'bleue', 3, 'Garde ouverte', P, 'Bloquer le tibia adverse au sol pour avancer.'],
    ['techniques/neutraliser-le-crochet-de-la-riva', 'Neutraliser le crochet De La Riva', 'bleue', 3, 'Garde ouverte', P, 'Défaire le crochet extérieur avant de passer.'],
    ['techniques/passer-la-de-la-riva', 'Passer la garde De La Riva', 'bleue', 3, 'Garde ouverte', P, 'Contourner la De La Riva une fois le crochet neutralisé.'],
    ['techniques/passer-le-lasso', 'Passer la garde lasso', 'bleue', 4, 'Garde ouverte', P, 'Contourner la garde lasso après avoir libéré le bras.'],
    ['techniques/passage-backstep', 'Le backstep', 'violette', 1, 'Demi-garde', P, 'Pivoter dos à l\'adversaire pour libérer la jambe.'],
    ['techniques/sortir-de-la-garde-x', 'Sortir de la garde X', 'violette', 1, 'Garde ouverte', P, 'Reprendre ses appuis quand on est pris en garde X.'],
  ]),
  ...build('Contrôles', [
    ['techniques/stabiliser-le-controle-lateral', 'Stabiliser le contrôle latéral', 'blanche', 3, 'Contrôle latéral', C, 'Fixer l\'adversaire sur le côté avant d\'attaquer.'],
    ['techniques/tenir-la-montee', 'Tenir la montée', 'blanche', 3, 'Montée', C, 'Garder l\'équilibre sur l\'adversaire qui cherche à sortir.'],
    ['techniques/garde-papillon', 'La garde papillon', 'blanche', 4, 'Garde ouverte', G, 'Garde assise avec crochets sous les cuisses adverses.', ['Butterfly guard']],
    ['techniques/kesa-gatame', 'Le kesa-gatame', 'blanche', 4, 'Contrôle latéral', C, 'Immobilisation latérale en écharpe, tête et bras contrôlés.'],
    ['techniques/front-headlock', 'Le front headlock', 'blanche', 5, 'Debout', C, 'Contrôler la tête par l\'avant d\'un adversaire penché.'],
    ['techniques/nord-sud', 'Le nord-sud', 'blanche', 5, 'Contrôle latéral', C, 'Immobilisation tête-bêche, torse sur torse.'],
    ['techniques/garde-araignee', 'La garde araignée', 'bleue', 1, 'Garde ouverte', G, 'Garde avec pieds dans les biceps et saisies de manches.', ['Spider guard']],
    ['techniques/kuzure-kesa-gatame', 'Le kuzure kesa-gatame', 'bleue', 1, 'Contrôle latéral', C, 'Variante du kesa-gatame avec le bras sous l\'aisselle.'],
    ['techniques/garde-de-la-riva', 'La garde De La Riva', 'bleue', 2, 'Garde ouverte', G, 'Crochet extérieur autour de la jambe avancée.', ['DLR']],
    ['techniques/garde-lasso', 'La garde lasso', 'bleue', 2, 'Garde ouverte', G, 'Enrouler la jambe autour du bras saisi à la manche.'],
    ['techniques/single-leg-x', 'La single leg X', 'bleue', 3, 'Jambes emmêlées', G, 'Contrôle d\'une jambe adverse entre les siennes.', ['Ashi garami']],
    ['techniques/garde-de-la-riva-inversee', 'La De La Riva inversée', 'bleue', 4, 'Garde ouverte', G, 'Crochet intérieur pour garder la jambe adverse.', ['Reverse De La Riva', 'RDLR']],
    ['techniques/garde-x', 'La garde X', 'bleue', 4, 'Garde ouverte', G, 'Jambes croisées sous l\'adversaire debout pour le soulever.', ['X-guard']],
    ['techniques/cinquante-cinquante', 'La 50/50', 'violette', 2, 'Jambes emmêlées', G, 'Position symétrique où chacun contrôle une jambe de l\'autre.', ['50/50']],
    ['techniques/garde-lapel', 'La garde lapel', 'violette', 3, 'Garde ouverte', G, 'Garde utilisant le revers de la veste comme saisie.'],
    ['techniques/garde-squid', 'La garde squid', 'violette', 4, 'Garde ouverte', G, 'Garde à revers passé autour de la jambe adverse.'],
    ['techniques/ushiro-ashi-garami', 'L\'ushiro ashi garami', 'marron', 1, 'Jambes emmêlées', C, 'Contrôle arrière d\'une jambe pour préparer une clé.'],
    ['techniques/saddle', 'La selle (saddle)', 'marron', 1, 'Jambes emmêlées', C, 'Contrôle intérieur de la jambe, très utilisé pour les clés de pied.', ['Saddle', 'Honey hole', 'Inside sankaku']],
    ['techniques/leg-knot', 'Le leg knot', 'marron', 2, 'Jambes emmêlées', C, 'Nouer les jambes pour bloquer la rotation adverse.'],
  ]),
  ...build('Transitions', [
    ['techniques/tirer-la-garde', 'Tirer la garde', 'blanche', 2, 'Debout', G, 'Amener le combat au sol en s\'installant en garde.'],
    ['techniques/passer-en-montee', 'Passer du contrôle latéral à la montée', 'blanche', 4, 'Contrôle latéral', C, 'Enjamber le ventre pour monter sans perdre le contrôle.'],
    ['techniques/placer-genou-sur-le-ventre', 'Placer le genou sur le ventre', 'blanche', 4, 'Genou sur le ventre', C, 'Poser le genou sur le ventre pour peser et rester mobile.'],
    ['techniques/prendre-le-dos', 'Prendre le dos', 'blanche', 4, 'Contrôle du dos', B, 'S\'installer dans le dos avec crochets et ceinture de sécurité.'],
    ['techniques/arm-drag', 'L\'arm drag', 'blanche', 5, 'Debout', D, 'Tirer le bras en travers pour passer sur le côté ou dans le dos.'],
    ['techniques/duck-under', 'Le duck under', 'bleue', 2, 'Debout', D, 'Passer sous le bras pour arriver sur le côté.'],
    ['techniques/slide-by', 'Le slide-by', 'bleue', 2, 'Debout', D, 'Glisser le bras adverse pour se décaler sur le flanc.'],
  ]),
  ...build('Soumissions', [
    ['techniques/cle-de-bras-garde-fermee', 'Clé de bras depuis la garde fermée', 'blanche', 4, 'Garde fermée', S, 'Hyperextension du coude en pivotant sous l\'adversaire.', ['Armbar garde fermée']],
    ['techniques/etranglement-croise-garde-fermee', 'Étranglement croisé (cross collar) depuis la garde fermée', 'blanche', 4, 'Garde fermée', S, 'Étranglement au col avec les mains croisées.', ['Cross collar choke']],
    ['techniques/kimura-garde-fermee', 'Kimura depuis la garde fermée', 'blanche', 4, 'Garde fermée', S, 'Clé d\'épaule en figure-quatre depuis la garde.'],
    ['techniques/americaine-controle-lateral', 'L\'américaine depuis le contrôle latéral', 'blanche', 4, 'Contrôle latéral', S, 'Clé d\'épaule en rotation externe, bras plaqué au sol.'],
    ['techniques/etranglement-croise-depuis-la-montee', 'L\'étranglement croisé depuis la montée', 'blanche', 4, 'Montée', S, 'Étranglement au col mains croisées depuis la montée.'],
    ['techniques/cle-de-bras-depuis-la-montee', 'La clé de bras depuis la montée', 'blanche', 4, 'Montée', S, 'Pivoter depuis la montée pour étendre le coude.'],
    ['techniques/guillotine', 'La guillotine', 'blanche', 4, 'Garde fermée', S, 'Étranglement en encerclant le cou par l\'avant.'],
    ['techniques/triangle-garde-fermee', 'Triangle depuis la garde fermée', 'blanche', 4, 'Garde fermée', S, 'Étrangler avec les jambes autour du cou et d\'un bras.'],
    ['techniques/etranglement-arriere', 'L\'étranglement arrière', 'blanche', 5, 'Contrôle du dos', S, 'Étranglement sanguin depuis le dos, bras autour du cou.', ['Mata leão', 'Rear naked choke']],
    ['techniques/etranglement-bras-tete', 'L\'étranglement bras-tête (arm triangle)', 'blanche', 5, 'Montée', S, 'Serrer la tête et un bras adverses ensemble.', ['Arm triangle', 'Kata gatame']],
    ['techniques/cle-de-cheville-droite', 'La clé de cheville droite', 'blanche', 5, 'Garde ouverte', S, 'Hyperextension de la cheville en la coinçant sous l\'aisselle.', ['Straight ankle lock']],
    ['techniques/kimura-controle-lateral', 'La kimura depuis le contrôle latéral', 'blanche', 5, 'Contrôle latéral', S, 'Clé d\'épaule en figure-quatre depuis le dessus.'],
    ['techniques/etranglement-avant-bras', 'L\'étranglement à l\'avant-bras', 'bleue', 1, 'Contrôle latéral', S, 'Presser l\'avant-bras sur le cou depuis le dessus.'],
    ['techniques/etranglement-ezequiel', 'L\'Ezequiel', 'bleue', 1, 'Montée', S, 'Étranglement avec une manche et l\'avant-bras.', ['Ezequiel']],
    ['techniques/anaconda', 'L\'anaconda', 'bleue', 2, 'Tortue', S, 'Étranglement bras-tête en roulant sous l\'adversaire.'],
    ['techniques/cle-de-poignet', 'La clé de poignet', 'bleue', 2, 'Garde fermée', S, 'Flexion forcée du poignet adverse.'],
    ['techniques/bulldog-choke', 'Le bulldog choke', 'bleue', 2, 'Contrôle du dos', S, 'Étranglement de côté en serrant la tête.'],
    ['techniques/darce', 'Le d\'Arce', 'bleue', 2, 'Tortue', S, 'Étranglement bras-tête avec le bras passé sous l\'aisselle.', ['Brabo']],
    ['techniques/etranglement-nord-sud', 'L\'étranglement nord-sud', 'bleue', 3, 'Contrôle latéral', S, 'Étranglement au bras depuis la position nord-sud.'],
    ['techniques/can-opener', 'Le can opener', 'bleue', 3, 'Garde fermée', S, 'Tirer la nuque vers l\'avant pour forcer l\'ouverture de la garde.'],
    ['techniques/schultz-front-headlock', 'Le Schultz front headlock', 'bleue', 3, 'Debout', S, 'Contrôle de tête par l\'avant menant à l\'étranglement.'],
    ['techniques/von-flue', 'Le Von Flue choke', 'bleue', 3, 'Contrôle latéral', S, 'Contre de la guillotine par pression de l\'épaule.'],
    ['techniques/omoplata-garde-fermee', 'Omoplata depuis la garde fermée', 'bleue', 4, 'Garde fermée', S, 'Clé d\'épaule avec les jambes en pivotant sur le côté.'],
    ['techniques/ciseau-de-tete', 'Le ciseau de tête', 'violette', 1, 'Contrôle latéral', S, 'Compression avec les jambes autour de la tête.'],
    ['techniques/neck-crank', 'Le neck crank', 'violette', 1, 'Contrôle du dos', S, 'Torsion du cou depuis le dos.'],
    ['techniques/cravate-peruvienne', 'La cravate péruvienne', 'violette', 2, 'Tortue', S, 'Étranglement bras-tête en posant la jambe sur la nuque.', ['Peruvian necktie']],
    ['techniques/mir-lock', 'Le Mir lock', 'violette', 2, 'Demi-garde', S, 'Clé d\'épaule depuis la demi-garde.'],
    ['techniques/chaise-electrique', 'La chaise électrique', 'violette', 3, 'Demi-garde', S, 'Écartèlement de la jambe depuis la demi-garde basse.', ['Electric chair']],
    ['techniques/triangle-inverse', 'Le triangle inversé', 'violette', 3, 'Tortue', S, 'Triangle de jambes placé depuis l\'arrière ou le dessus.'],
    ['techniques/kneebar', 'La clé de genou', 'marron', 1, 'Jambes emmêlées', S, 'Hyperextension du genou en le plaquant contre les hanches.', ['Kneebar']],
    ['techniques/gogoplata', 'La gogoplata', 'marron', 1, 'Garde fermée', S, 'Étranglement avec le tibia placé sous la gorge.'],
    ['techniques/bicep-slicer', 'Le bicep slicer', 'marron', 1, 'Garde fermée', S, 'Compression du biceps qui force le coude.'],
    ['techniques/boston-crab', 'Le Boston crab', 'marron', 1, 'Garde ouverte', S, 'Clé de dos et de jambes en se retournant.'],
    ['techniques/toe-hold', 'Le toe hold', 'marron', 1, 'Jambes emmêlées', S, 'Torsion du pied en figure-quatre.'],
    ['techniques/calf-slicer', 'Le calf slicer', 'marron', 2, 'Jambes emmêlées', S, 'Compression du mollet qui force le genou.'],
    ['techniques/heel-hook', 'Le heel hook', 'marron', 2, 'Jambes emmêlées', S, 'Rotation du talon qui charge le genou.'],
    ['techniques/twister', 'Le twister', 'marron', 2, 'Contrôle du dos', S, 'Torsion de la colonne en contrôlant une jambe.'],
  ]),
]

/** Rapprochements avec les 13 fiches historiques, décidés explicitement (aucune fusion automatique). */
export const HISTORICAL_LINKS: Record<string, string> = {
  'basejjb:techniques/balayage-old-school': 'e5ddf313-1356-4d36-9603-9a37f11bf908',
}

/** Rapprochements ambigus : fiche historique générique ↔ fiche source rattachée à une position. À arbitrer, rien n'est fusionné. */
export type Proposal = 'meme_technique' | 'distinctes' | null
export const AMBIGUOUS_CANDIDATES: Record<string, { ids: string[]; reason: string; proposal: Proposal; argument: string }> = {
  'basejjb:techniques/americaine-controle-lateral': { ids: ['bb1fedb4-b3e1-4a40-aeba-ac381feb0fa2'], reason: 'Fiche historique « Americana » générique ; la source la rattache au contrôle latéral.', proposal: 'meme_technique', argument: 'Même clé d\'épaule (rotation externe) ; la fiche source fixe la position d\'apprentissage. Proposition : la fiche historique reste la fiche générique, la fiche source en est la déclinaison depuis le contrôle latéral.' },
  'basejjb:techniques/kimura-garde-fermee': { ids: ['7e62e9b6-ecb2-47e7-892e-3440789ec702'], reason: 'Fiche historique « Kimura » générique ; deux fiches source (garde fermée, contrôle latéral).', proposal: 'meme_technique', argument: 'Même clé d\'épaule (figure-quatre, rotation interne) ; la source la décline depuis la garde fermée. Même famille (Soumissions) et même grade (blanche) : aucun effet sur la matrice.' },
  'basejjb:techniques/kimura-controle-lateral': { ids: ['7e62e9b6-ecb2-47e7-892e-3440789ec702'], reason: 'Fiche historique « Kimura » générique ; deux fiches source (garde fermée, contrôle latéral).', proposal: 'meme_technique', argument: 'Même clé d\'épaule (figure-quatre, rotation interne) ; la source la décline depuis le contrôle latéral. Même famille (Soumissions) et même grade (blanche) : aucun effet sur la matrice.' },
  'basejjb:techniques/cle-de-bras-garde-fermee': { ids: ['6261397f-7c2a-4fc0-977a-575ac832db17'], reason: 'Fiche historique « Juji Gatame » générique ; deux fiches source (garde fermée, montée).', proposal: 'meme_technique', argument: 'Juji gatame = clé de bras en hyperextension du coude ; la source la décline depuis la garde fermée. Même famille et même grade (blanche).' },
  'basejjb:techniques/cle-de-bras-depuis-la-montee': { ids: ['6261397f-7c2a-4fc0-977a-575ac832db17'], reason: 'Fiche historique « Juji Gatame » générique ; deux fiches source (garde fermée, montée).', proposal: 'meme_technique', argument: 'Juji gatame = clé de bras en hyperextension du coude ; la source la décline depuis la montée. Même famille et même grade (blanche).' },
  'basejjb:techniques/triangle-garde-fermee': { ids: ['b4199da6-ac3a-49c2-8ea6-cbf551ea9042'], reason: 'Fiche historique « Triangle » générique ; la source la rattache à la garde fermée.', proposal: 'meme_technique', argument: 'Même étranglement de jambes en triangle ; la source le place en garde fermée. Le triangle inversé reste une fiche distincte.' },
  'basejjb:techniques/omoplata-garde-fermee': { ids: ['45321cca-c12e-40f0-bea0-926a4308a72e'], reason: 'Fiche historique « Omoplata » générique ; la source la rattache à la garde fermée.', proposal: 'meme_technique', argument: 'Même clé d\'épaule avec les jambes ; la source la place en garde fermée. Le balayage omoplata reste une fiche distincte (renversement).' },
  'basejjb:techniques/stabiliser-le-controle-lateral': { ids: ['f8dd2abf-ba8a-45d4-a822-cebf2c1552f0'], reason: 'Fiche historique « Side Control » (position) ; la source décrit l\'action de stabiliser.', proposal: 'distinctes', argument: '« Side Control » décrit la position ; la fiche source décrit l\'action de la stabiliser. Proposition : fiches distinctes, la position reste le point de départ de l\'action.' },
  'basejjb:techniques/demi-garde-sous-crochet': { ids: ['30f8d8d7-8702-449a-9317-b6de728b785a'], reason: 'Fiche historique « Esgrima » (demi-garde avec underhook) ; proche de cette technique et du principe du sous-crochet.', proposal: 'distinctes', argument: '« Esgrima » décrit la demi-garde du dessous avec underhook (une position) ; la fiche source décrit l\'action d\'obtenir cet underhook, dont le résultat est cette position. Arbitrage DT du 10/12/2026 : distinctes mais associées (la position et l\'action qui y mène).' },
  'basejjb:principes/sous-crochet': { ids: ['30f8d8d7-8702-449a-9317-b6de728b785a'], reason: 'Fiche historique « Esgrima » (demi-garde avec underhook) ; proche de ce principe et de la technique en demi-garde.', proposal: 'distinctes', argument: 'Un principe pédagogique (le sous-crochet en général) n\'est pas une position ni une technique évaluable : fiches distinctes.' },
}
