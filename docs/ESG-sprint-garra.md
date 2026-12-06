# ESGRIMA — Sprint GARRA (base `f8b05ab`, 06/12/2026)

« ESGRIMA — Cada treino conta. Chaque entraînement compte. »

Configuration unique : `src/lib/fighterConfig.ts` (statuts, barème XP, hypothèse de pratique, Garra, Conquistas).
Moteurs : `fighterXp.ts` (XP + statut), `garra.ts`, `conquistas.ts`, `fighterActions.ts` (Chief of Staff), base commune `practiceDates.ts`.
Tout est **calculé** à partir des données existantes (Journal `esg_sessions`, expériences `esg_experiences`, bibliothèque visible) : rien n'est stocké, aucune migration, aucune dépendance.

## 1. Modèle de progression (Minha Jornada)

| Statut | Repère JJB | Heures | Techniques distinctes | XP min |
|---|---|---:|---:|---:|
| Rookie | Blanche débutant | 0 | 0 | 0 |
| Practitioner | Blanche confirmé | 100 | 10 | 1 200 |
| Fighter | Bleue | 450 | 30 | 5 100 |
| Warrior | Violette | 1 000 | 60 | 11 200 |
| Elite Fighter | Marron | 1 700 | 100 | 19 000 |
| Mastermind | Noire | 2 500 | 150 | 28 000 |

- Les **trois conditions** sont exigées conjointement. La progression affichée est le **minimum** des trois avancements (relatifs au statut courant) et reste < 100 % tant qu'une condition manque. L'accueil affiche chaque condition (valeur / cible, ✓ si remplie).
- Repères pédagogiques propres à ESGRIMA, sans équivalence officielle ; le professeur reste seul responsable des ceintures (affiché sur la page « Comprendre ma progression »).
- Hypothèse : 3 × 1 h 30 × 45 semaines = 202,5 h/an → Practitioner ≈ 0,5 an, Fighter ≈ 2,2 ans, Warrior ≈ 4,9 ans, Elite ≈ 8,4 ans, Mastermind ≈ 12,3 ans.
- Remarque : avec le barème, XP min = heures × 10 + techniques × 20. La condition XP n'est donc jamais plus exigeante que les deux autres réunies ; elle est conservée telle que demandée.

### Barème XP (inchangé)
+10 XP / heure personnelle · +20 XP première pratique d'une technique · +10 XP par nouvelle date de pratique (consolidation). Heures collectives, consultations, doublons du même jour et dates futures : 0 XP. Une consolidation ne compte jamais comme technique distincte.

### Capacité de la bibliothèque (vérifiée en PROD le 06/12/2026)
39 techniques disponibles (toutes partagées par le staff). Suffisant pour Practitioner (10), Fighter (30) et Arsenal (25).
**Écart** : Warrior (60, manque 21), Elite Fighter (100, manque 61), Mastermind (150, manque 111) sont inatteignables avec la bibliothèque actuelle. Aucune exigence réduite, aucune technique créée ; l'écart est affiché honnêtement sur la page pédagogique (calculé dynamiquement).

## 2. Garra (court terme)
- Semaine ISO du lundi au dimanche, remise à zéro chaque lundi.
- Dimensions : entraînements (séances du Journal, avec ou sans durée) ; nouvelles techniques (1re date de pratique dans la semaine) ; consolidations (dates de la semaine sur une technique déjà pratiquée auparavant ou plus tôt dans la semaine).
- Score = Σ min(réalisé, objectif) / Σ objectifs. Objectif initial 2 / 1 / 1 → chaque action = 25 %.
- Objectifs réglables par le membre (bouton « Ajuster » : 0–7 entraînements, 0–5 nouvelles techniques, 0–5 consolidations, au moins un objectif).
- **Semaine de repos** (récupération, vacances, blessure) : aucun score, aucun message de relance, aucune mission Garra ; la série Casca Grossa n'est pas interrompue. Aucun retrait d'XP, de statut ou de Conquista en cas d'inactivité.

## 3. Conquistas (moyen terme)
| Conquista | Sens | Règle implémentée |
|---|---|---|
| Casca Grossa | La ténacité | 4 semaines ISO consécutives avec ≥ 1 séance. Semaine de repos déclarée : ni comptée ni bloquante. Semaine en cours sans séance : ne casse pas la série en cours. |
| Cem Horas | Les cent heures | ≥ 100 h personnelles (durées renseignées). |
| Arsenal | La diversité technique | ≥ 25 techniques distinctes pratiquées. |
| Especialista | La spécialisation | ≥ 10 dates distinctes de pratique d'une même technique. |
| A Volta | Le retour | Une séance précédée d'au moins 30 jours **sans** séance (écart de dates − 1 ≥ 30). |
| Centurião | L'expérience | ≥ 100 séances. |

États : verrouillé (0), en cours (arc de progression), débloqué (date de déblocage recalculée). Médaillons SVG originaux (octogones noir/or/rouge). Pas de bonus XP. Recalcul permanent : une correction des données sources peut retirer une distinction.

## 4. Chief of Staff — moteur de motivation
Candidats calculés : séance sans durée (+10 XP / heure) ; Garra (consolider, découvrir, s'entraîner) ; Conquista la plus proche ; enrichir le jeu technique ; prochain statut (conditions restantes réelles). Classement par **effort estimé** (≈ nombre d'actions ; heures converties à 1 h 30 par séance), dédoublonnage par destination, diversité des objectifs, **3 missions maximum**. Chaque mission affiche ses bénéfices exacts (XP du barème, % Garra, Conquista, statut). Missions affichées sur l'accueil (Bora treinar!) et en tête du Chief of Staff.

## 5. Accueil et navigation
Ordre strict : 01 Minha Jornada → 02 Garra → 03 Conquistas → 04 Bora treinar!. Retirés de l'accueil : cartes tatami/capsules, vie du club. Conservés : /intensite, /bagage, Journal, Chief of Staff, Culture, Presentes. Planning ajouté à la navigation secondaire « Découvrir » (Culture JJB · Presentes · Planning). Nouvelles pages : /progression, /conquistas.

## 6. Pratiquants expérimentés — proposition (NON implémentée, à valider DT + PO)
Constat : le calcul utilise déjà tout l'historique enregistré dans ESGRIMA (rien n'est perdu). Un pratiquant qui arrive avec des années de JJB repart en revanche de zéro.

Proposition « Parcours antérieur déclaré » :
1. Nouvelle table `esg_prior_practice` (owner_id, heures_declarees, periode_debut, periode_fin, club, ceinture_declaree, commentaire, statut `declare | valide_prof`, valide_par, valide_le), RLS propriétaire + lecture staff. **Migration requise → autorisation DT.**
2. Seules les **heures déclarées** peuvent compter, et uniquement après validation par un professeur (rôle staff), affichées séparément : « 850 h déclarées (validées) + 42 h enregistrées dans ESGRIMA ».
3. La ceinture déclarée est **informative** : jamais convertie en XP ni en statut.
4. Les techniques distinctes ne sont pas déclarables : elles se construisent dans ESGRIMA (les capsules restent la preuve de pratique). Option à arbitrer : déclaration de techniques connues, validées par le professeur.
5. Les Conquistas restent calculées sur les seules données enregistrées.
En attendant : aucune donnée déclarée n'est utilisée.

## 7. Écarts et arbitrages ouverts
1. **Persistance des réglages Garra** (objectifs, semaines de repos) : stockés sur l'appareil (localStorage), faute de migration autorisée → non partagés entre téléphone et PC. Proposition : colonne `garra_settings jsonb` sur une table membre ESGRIMA (migration à autoriser).
2. **Bibliothèque** : 39 techniques ; Warrior, Elite Fighter, Mastermind inatteignables tant que la bibliothèque n'atteint pas 60 / 100 / 150 capsules.
3. **Noms partagés** : les personas des pages de détail /intensite (Rookie… Gladiator, h/semaine) et /bagage (Explorer… Mastermind) réutilisent des noms proches des statuts (Fighter, Warrior, Mastermind) avec un autre sens. À renommer pour éviter la confusion (proposition : « rythme » et « bagage » sans noms de statut).
4. **A Volta** : interprétation « au moins 30 jours complets sans séance » — à valider.
5. **Garra « entraînements »** : une séance compte même sans durée ; les XP horaires, eux, attendent la durée.
6. **Données PROD actuelles** (06/12) : 3 membres, 3 séances (1 sans durée), 2 expériences. Le recalcul historique s'applique, mais la recette réelle reste à faire par le PO.

## 8. Capitalisation ADM
- **Mise à jour documentaire : faite** (ce fichier, versionné dans le dépôt).
- **Mise à jour des tickets en base ADM : NON faite.** Aucune table de tickets ADM n'est accessible depuis le projet Supabase ESGRIMA, et la contrainte « aucun impact sur ADM » interdit d'écrire dans un autre projet. À reporter dans ADM (numéros à attribuer dans ADM) :
  - Référentiel de progression martiale v2 (3 conditions) — livré.
  - Garra hebdomadaire + semaines de repos — livré (persistance locale, écart 1).
  - Conquistas v1 (6 distinctions) — livré.
  - Chief of Staff moteur de motivation — livré.
  - Page « Comprendre ma progression » — livrée.
  - Initialisation des pratiquants expérimentés — proposition en attente DT/PO.

## Retour arrière
Branche `rollback/prod-pre-garra` (= `f8b05ab`).
