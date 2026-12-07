# ESGRIMA — UX 2.0 Sprint 2 (07/12/2026)

Ordre de mission DT, orientations validées par le PO le 07/12/2026. Rollback : branche `rollback/pre-sprint2` (f7f7a46).

## Livré

| Décision | Ticket | Contenu |
|---|---|---|
| — | ESG-0046 | Accueil en cinq blocs : Mon profil de combattant, Enregistrer un entraînement, Ma progression, Mon jeu, Mes inspirations. Rôle et e-mail retirés du bloc profil (toujours visibles dans le menu profil). |
| DEC-UX2-06 | ESG-0040 | Bloc « Mes inspirations » : ajout d'un combattant et accès à l'espace Inspiration. État vide explicite : aucun combattant ni vidéo inventés. |
| DEC-UX2-07 | ESG-0041 | Six emblèmes originaux (`src/components/StatusEmblem.tsx`, SVG locaux) : épées croisées, bouclier, flamme, crâne, bouclier renforcé, couronne. Statuts ESGRIMA, pas des grades officiels de JJB. |
| DEC-UX2-08 | ESG-0042 | « Mon engagement » et « Mes objectifs » déplacés dans Entraînement (page Mes séances). Objectifs affichés un par un avec leur état et leur poids ; explication du calcul en cas de personnalisation. |
| DEC-UX2-10 | ESG-0044 | Ma progression : nombre de techniques non plafonné, mention « ne mesure pas leur maîtrise », avance sur les seuils techniques des statuts suivants (ex. « Seuil Fighter de 30 techniques déjà dépassé »). |
| DEC-UX2-11 | ESG-0045 | Seuils et conditions de changement de statut inchangés (`src/lib/fighterConfig.ts` non modifié). |

## Capitalisé, non développé

- DEC-UX2-09 / ESG-0043 — Profil à cinq dimensions (Expérience, Technicité, Régularité, Maîtrise, Polyvalence) et radar : modèle de calcul à soumettre au DT et au PO (Sprints 3 et 4). La Technicité ne sera pas une condition bloquante.
- ESG-0047 — « Mon jeu » : aucune donnée de technique favorite n'existe ; la note de séance n'est pas utilisée comme préférence. Un choix de favorites demande une migration (à valider DT).

## Engagement hebdomadaire — contrôle de conformité

Règle validée : premier entraînement 25 %, deuxième entraînement 25 %, nouvelle technique 25 %, consolidation 25 %.
Implémentation (`garraWeek`, objectifs par défaut 2/1/1) : conforme. Chaque objectif vaut 100 / nombre d'objectifs ; aucune pénalité, semaine de repos neutralisée.

Écarts signalés au DT :
1. Les objectifs personnalisés et les semaines de repos sont conservés sur l'appareil (stockage local), pas en base : ils ne suivent pas le pratiquant d'un appareil ou d'un compte à l'autre (cf. ESG-0027, suspendu).
2. Depuis le correctif P0 du 07/12, une nouvelle technique ou une consolidation est aussi reconnue quand elle figure dans une séance du Journal (import compris), plus seulement via une évaluation.

## Contrôles

Tests avant implémentation (Vitest/RTL), 448 tests, lint, typecheck et build. Contrôle visuel du build sur données simulées (390 px et 1440 px, Accueil et Entraînement).
