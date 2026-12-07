# ESGRIMA — UX 2.0, Sprint 1 : navigation et sémantique

Date : 7 décembre 2026 · Branche : `feature/esgrima-ux2-sprint1` · Tickets ADM : ESG-0033 à ESG-0037.
Statut : livré en Preview, en attente de validation DT et PO. Aucun passage en production.

## Rollback

- Avant fusion : rien à faire. La production (`main`, commit `df94ac6`) n'est pas modifiée ; supprimer la branche suffit.
- Après fusion dans `main` : `git revert <commit de fusion> -m 1`, puis `npm run test && npm run lint && npm run build`, puis push sur `main` (déploiement Vercel automatique).
- Aucune migration, aucune donnée modifiée : aucun rollback de base n'est nécessaire.

## Périmètre livré

- Cinq entrées principales, dans l'ordre : Accueil, Techniques, Progression, Entraînement, Inspiration. Barre horizontale en haut sur PC, barre fixe en bas sur mobile (5 colonnes, zone de sécurité, contenu non masqué).
- Pages auparavant orphelines : `/bagage` (« Mon arsenal technique ») sous Techniques, `/intensite` (« Mon activité sportive ») sous Entraînement.
- Réorganisation : Bibliothèque, Mon arsenal technique, Enchaînements, Mes ressources (Techniques) ; Ma progression, Mes accomplissements, Mes objectifs, Référentiel, Correspondances (Progression) ; Mes séances, Mon activité sportive, Planning du club, Ma saison (Entraînement) ; Combattants (état vide), Culture JJB, Mes cadeaux (Inspiration). Toutes les routes historiques sont conservées.
- Action principale sur l'accueil : « Enregistrer un entraînement » ouvre le formulaire existant du Journal (`/journal?nouvelle=1`) en un clic.
- Sémantique : Minha Jornada → Mon profil de combattant ; Garra → Mon engagement ; Conquistas → Mes accomplissements ; Bora treinar! → Mes objectifs (bloc) ; XP → points d'expérience ; Capsules → Techniques ; Bagage → Mon arsenal technique ; Intensité → Mon activité sportive ; Presentes → Mes cadeaux ; Chief of Staff → Recommandations de progression.
- Dimensions distinctes : les statuts Rookie → Mastermind restent réservés au statut ESGRIMA. Niveaux d'activité : Découverte, Régulier, Assidu, Intensif, Très intensif. Niveaux de couverture technique : Premiers pas, Boîte à outils, Répertoire, Système de jeu, Arsenal étendu. Seuils et identifiants inchangés.
- Accomplissements en français (identifiants inchangés) : Ténacité, Cent heures, Arsenal, Spécialiste, Le retour, Centurion.

## À valider par le PO

- Noms proposés hors du tableau validé : niveaux d'activité, niveaux de couverture technique, noms des accomplissements, « Mes cadeaux », « Ma saison », « Mes séances », « Combattants ».
- « Mon engagement » (ex-Garra) est désormais affiché dans Entraînement › Mon activité sportive, comme le prévoit la table de réorganisation. Il reste aussi sur l'accueil jusqu'à la refonte de l'accueil (Sprint 2), qui décidera de son emplacement définitif.

## Hors périmètre (non développé)

Refonte complète de l'accueil, profil de combattant, synthèse IA, migration des évaluations, intégration YouTube, créneaux du club, algorithmes XP, migration Supabase.
