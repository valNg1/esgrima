# ESG-0102 — Road to Black Belt : formule, règles et limites

Source : ordre de mission PO « MISSION ESGRIMA — ROAD TO BLACK BELT » du 11/12/2026 23:55 (« Tous les arbitrages fonctionnels ci-dessous sont validés par le PO »). Les interprétations prises par le développeur sont marquées **À valider**.

## Score Road to Black Belt (`src/lib/roadToBlackBelt.ts`)

Paliers pédagogiques ESGRIMA : Blanche 0 · Bleue 20 · Violette 45 · Marron 75 · Noire 100. Ce n'est pas une certification officielle de grade. Le grade déclaré reste indépendant.

| Parcours | Techniques | Amplitude |
|---|---|---|
| 0 → 20 | blanches | 20 |
| 20 → 45 | bleues | 25 |
| 45 → 75 | violettes | 30 |
| 75 → 87,5 | marron | 12,5 |
| 87,5 → 100 | noires | 12,5 |

1. **Fiches retenues**
   - Les fiches de la matrice ESG-0068 : Base JJB évaluables (hors principes et fiches non évaluables), rattachées à l'une des 8 familles et à une ceinture.
   - Les doublons canoniques sont exclus (même `canonical_key`).
   - Une fiche historique « même technique » évalue ses déclinaisons.
2. **Maîtrise d'une fiche** : M = (efficacité + facilité) / 2, à partir de la technique personnelle reliée (relation identique ou variante).
   - Si plusieurs techniques sont reliées à la même fiche, la meilleure maîtrise est retenue (**À valider**).
3. **Capital** : C = (M − 1) / 4, compris entre 0 et 1.
   - Une fiche non évaluée, ou dont l'efficacité ou la facilité manque, a un capital de 0.
   - Elle n'est jamais présentée comme un point faible.
4. **Par grade**
   - Capital de famille = moyenne des C de ses fiches dans ce grade.
   - Capital global = moyenne des seules familles représentées dans ce grade. Une famille absente du référentiel de ce grade n'est pas pénalisée.
5. **Palier acquis** si les trois conditions sont réunies :
   - capital global ≥ 0,80 ;
   - chaque famille représentée ≥ 0,50 ;
   - tous les paliers précédents sont acquis.
   Les compétences avancées sont conservées mais ne permettent pas de sauter un palier.
6. **Palier en cours** (le premier non acquis) :
   - R = min(1, global / 0,80, famille la plus faible / 0,50) ;
   - score = début du parcours + R × amplitude.
   Si tous les paliers sont acquis, le score vaut 100. Il est toujours borné entre 0 et 100.
7. **Précision**
   - Aucun arrondi intermédiaire.
   - Les seuils sont comparés avec une tolérance de 1e-9, qui absorbe uniquement les erreurs de virgule flottante : les capitaux sont des multiples de 1/8 divisés par des effectifs inférieurs à 1 000.
   - Le score est affiché tronqué à une décimale, jamais arrondi au supérieur.
   - Un palier n'est affiché atteint que s'il est acquis.
8. **Hors score** : la préférence, les badges et les stripes n'interviennent pas (pas de double comptage). Il n'y a aucun XP.
9. **Prochain objectif**
   - Dans le palier en cours, la famille la plus faible si elle est sous 50 %, sinon la famille au plus faible capital (le capital global est sous 80 %).
   - Au plus trois fiches de cette famille, chacune marquée « à évaluer », « note à compléter » ou « à consolider ».
10. **Évolution mensuelle réelle**
    - Table `esg_progress_snapshots` : un instantané par combattant et par mois, enregistré quand l'Accueil calcule un score différent de celui déjà enregistré pour le mois.
    - La base ne conserve pas l'historique des notes : aucun mois antérieur à décembre 2026 n'est reconstitué.

### Limites connues
- **Ceinture noire** : le référentiel Base JJB importé ne contient aucune fiche de ceinture noire. La sous-étape 87,5–100 n'est donc pas calculable : le score plafonne à 87,5, et l'Accueil l'indique, tant que des techniques noires ne sont pas ajoutées.
- **Famille à une seule fiche** : la condition « chaque famille ≥ 50 % » rend une famille à une seule fiche déterminante. Par exemple, Dos en blanche ne compte qu'une fiche : tant qu'elle n'est pas évaluée, R vaut 0 sur ce palier. C'est la règle validée ; elle peut surprendre un combattant.
- **Fiches sans ceinture** : les fiches historiques sans ceinture ne sont pas des paliers. Elles comptent seulement à travers les fiches Base JJB qu'elles déclinent.
- **Avant décembre 2026** : l'évolution mensuelle ne remonte pas avant le premier calcul.

## Ma conquête technique (`src/lib/conquest.ts`, `src/components/TechnicalConquest.tsx`)
- Un carré par fiche de la matrice, sur 8 familles (Debout, Gardes, Passages, Renversements, Contrôles, Dos, Défenses, Soumissions), avec le compteur évaluées / total.
- Couleur selon le score de la fiche dans le moteur ESG-0068 (moyenne efficacité, facilité, préférence) : vert ≥ 4, orange > 3 et < 4, rouge ≤ 3, gris non évaluée.
- Une fiche est **écartée de l'arsenal** (carré barré et atténué) quand son score est ≤ 3 et que la préférence des techniques reliées est < 2.
- Un clic sur une famille ouvre sa liste complète, sur l'Accueil :
  - filtres ceinture, état (évaluée, incomplète, non évaluée) et préférence (favorites ≥ 4, neutres 2–3, peu appréciées < 2, non notée ; **À valider**) ;
  - notation directe 1–5 sur efficacité, facilité et préférence ;
  - la première note d'une fiche non reliée crée la technique personnelle et sa correspondance « identique » ;
  - tout se recalcule immédiatement.
- La matrice ESG-0068 et son moteur restent disponibles dans Mes techniques.

## Arsenal personnel (`src/lib/arsenal.ts`)
Le classement demande les trois notes. Les règles s'appliquent dans cet ordre :
1. Mes armes : moyenne ≥ 4.
2. Écartée : moyenne ≤ 3 et préférence < 2. La technique et son historique sont conservés ; elle n'est jamais un axe d'amélioration.
3. Mon potentiel : préférence ≥ 4 et maîtrise < 4.
4. Mes acquis : maîtrise ≥ 4 et préférence ≤ 2 (seuil « peu appréciée » : **À valider**).
5. Non prioritaires : toutes les autres.

L'axe d'amélioration correspond à une moyenne ≤ 3 sauf si la préférence est < 2.

## À toi de jouer (`src/lib/recommendations.ts`)
Au plus trois recommandations, dans cet ordre, chacune seulement si les données réelles la justifient :
- **A. Développer mon jeu** : la technique de « Mon potentiel » la plus appréciée, puis la plus maîtrisée.
- **B. Consolider mes fondamentaux** : une fiche du prochain objectif Road to Black Belt.
  - Une technique peu appréciée (préférence < 2) n'est proposée que si elle est la seule possible, avec une explication.
- **C. Prochaine distinction** : le badge Expert le plus proche, avec les règles ESG-0059 inchangées, et le compte de badges restants avant la stripe.

## Isolation
- Les notes sont isolées côté serveur par la RLS (`esg_practitioner_key`), comptes liés compris. L'Accueil ne refiltre pas par identifiant de compte, pour ne pas casser les comptes liés.
- `esg_progress_snapshots` : RLS propriétaire, testée en UAT puis en PROD (un autre membre ne lit ni ne modifie les relevés).

## Version 2 — pré-revue UAT PO du 12/12/2026 (commit 693e6ef)
- **Scoring PO, partout** (matrice, carrés, arsenal, KPI, recommandations), comparé avant arrondi :
  - moyenne (efficacité + facilité + préférence) / 3 ;
  - < 3 point faible, ≥ 3 et < 4 potentiel, ≥ 4 point fort ;
  - notes incomplètes = non évaluée.
  Ce scoring remplace les sections « Arsenal personnel » et « Ma conquête technique » ci-dessus pour les seuils.
- **Règles conservées séparément**
  - Écartée de l'arsenal : moyenne ≤ 3 et préférence < 2. La technique est conservée et ne compte ni en potentiel ni en point faible.
  - Mes acquis : maîtrise ≥ 4 et préférence ≤ 2.
  - Non prioritaires : préférence ≤ 2, hors acquis et écartées (**À valider**).
  - Développer mon jeu : préférence ≥ 4 et maîtrise < 4.
- **Points forts**
  - Une seule définition : score ≥ 4. Le KPI « Techniques maîtrisées » est égal à la liste « Mes points forts ».
  - Les badges (règles ESG-0059 inchangées) et les forces déclarées sont dans Mon profil détaillé.
- **Accueil**
  - Profil : visuel, nom, statut, ceinture, 3 KPI et commentaire calculé sur les données réelles (`src/lib/progressComment.ts`).
  - Road to Black Belt réduit au titre, au score et à la frise. Le détail est dans « Voir le détail », avec les familles sous 50 % qui bloquent le palier.
  - Six catégories cliquables dans Ma conquête technique.
- **Formule Road to Black Belt** : inchangée en attendant l'arbitrage du DT. Voir le diagnostic ADM `docs/adm/esgrima/06-uat/diagnostic-road-to-black-belt-2026-12-12.md`.

## Version 3 — arbitrage DT du 12/12/2026 (option A)
- **Score = capital acquis sur tous les grades**, indépendamment des paliers franchis : score = Σ amplitude du grade × min(1, capital global du grade / 0,80).
  - Amplitudes : blanche 20, bleue 25, violette 30, marron 12,5, noire 12,5.
  - Le score reste borné entre 0 et 100 ; aucun arrondi intermédiaire ; affichage tronqué.
- **Paliers validés** : conditions PO inchangées (global ≥ 80 %, chaque famille représentée ≥ 50 %, paliers précédents validés).
  - Ils sont distingués sur la frise : la barre dorée montre le score acquis, la coche ✓ un palier validé.
  - Le « prochain palier à valider » est le premier palier non validé.
- **Non prioritaires** : préférence ≤ 2, hors acquis et écartées. Règle validée par le DT le 12/12.
- **Contrôle sur les données du PO au 12/12** : 15,5141, affiché 15,5 / 100, aucun palier validé. Valeur calculée, pas codée en dur.
