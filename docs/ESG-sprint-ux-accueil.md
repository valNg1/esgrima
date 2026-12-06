# ESGRIMA — Sprint UX « Accueil sportif » (revue PO du 06/12/2026, base fb42158)

## Livré
- Responsive desktop : conteneur jusqu'à 1760 px (fin des colonnes centrales étroites), grilles adaptatives (accueil, journal, capsules, Culture, Presentes, bibliothèque), scrollbar interne de la liste Bibliothèque supprimée (fiche collante sur PC), capsule centrée en lecture (max 5xl). Vérifié à 390 / 768 / 1024 / 1440 / 1920 px : aucun débordement horizontal, aucune scrollbar interne dans le contenu.
- Accueil dans l'ordre imposé : hero Fight Club → identité sportive (2 cartes) → « À toi de jouer » → Planning Infinity Combat → Découverte (Culture JJB à la une).
- Graphique horizontal d'activité du club retiré de l'accueil, déplacé à l'identique (saisie staff incluse) dans la vue détaillée Intensité.
- Carte Intensité : semaine, moyenne 4 semaines, cumul saison ; persona ; détail sur /intensite (graphique vertical compact, niveaux, volume collectif séparé).
- Carte Bagage technique : capsules distinctes explorées et évaluées par le pratiquant ; détail sur /bagage (galerie chronologique avec vignette, note, semaine ; vues Enseignées / Explorées / À consolider / Évaluées positivement ; « Mes évaluations » conservé).
- 10 avatars originaux en SVG (aucune ressource externe, aucun coût).
- Saisie ou confirmation de la durée de chaque séance dans le Journal (1 h / 1 h 30 / 2 h / autre).
- Seuils dans `src/lib/personas.ts` (`min`), paramètres dans `PERSONA_CONFIG`.

## Données
- Heures personnelles = `esg_sessions.duration_min` du pratiquant (table et RLS existantes). Aucune migration.
- Heures collectives (`esg_weekly_volume`) affichées à part, jamais attribuées aux élèves.
- Semaine sans séance avec durée = « non renseignée », jamais 0 h.
- Staff : la RLS autorise la lecture des séances et tâches des élèves ; tous les calculs personnels filtrent sur `owner_id = utilisateur connecté`.

## À valider (PO / DT)
1. Persona d'intensité calculé sur la moyenne des 4 dernières semaines (semaine en cours incluse), à partir de 2 semaines renseignées ; sinon « Non renseigné ».
2. « À consolider » = dernière note < 4★ ; « Évaluées positivement » = dernière note ≥ 4★ (ressenti, pas maîtrise).
3. « Enseignées » = capsules visibles dans la bibliothèque (partagées par l'équipe + capsules personnelles).
4. Seuils modifiables dans le code (pas d'écran d'administration) : un écran PO nécessiterait une table et une migration.
5. Radar JJB : absent du dépôt à ce jour ; l'emplacement Découverte et l'action « Nouvelles vidéos » sont à brancher à sa livraison.
6. Actions limitées à 5, séances des 30 derniers jours ; pour le staff, cours « en préparation » dans les 7 jours.

## Retour arrière
Branche `rollback/prod-pre-sprint-ux` (= fb42158).
