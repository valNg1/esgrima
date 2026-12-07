# ESG-0038 — Export / import Excel des capsules

Date : 7 décembre 2026. Aucune migration, aucune dépendance ajoutée, aucun coût.

## Export livré au PO

`ESGRIMA-capsules-dates-apprentissage.xlsx` : onglet « Capsules », 39 capsules dans l'ordre ESG-T-0001 → ESG-T-0039.
Colonnes : Identifiant (UUID de la capsule), N° d'ordre, Nom de la technique, Famille technique, Date d'apprentissage (en jaune, à compléter, validation de date), Notes originales du PO.
Noms et notes vérifiés par empreinte MD5 contre la production. 20 dates préremplies (notes datées du PO), 19 vides : aucune date inventée.

## Import (Administration › Import Excel des capsules)

- Lecture du .xlsx dans le navigateur, sans dépendance (`src/lib/xlsxReader.ts`).
- Deux modes : mise à jour des capsules existantes (par Identifiant) ; création de nouvelles capsules (lignes sans Identifiant).
- Prévisualisation avant écriture : capsules à mettre à jour / inchangées, nouvelles capsules, doublons (identifiant répété, nom déjà présent), dates invalides ou futures, erreurs par ligne. Écriture uniquement après confirmation.
- Mise à jour : seule la colonne `learned_on` est écrite ; une date vide n'efface rien. Ressources, vidéos, notes, évaluations, expériences et associations sont conservées. Aucun cadeau.
- Création : capsules taguées `import-excel` ; famille hors référentiel laissée vide et signalée « à valider » ; un seul cadeau pour tout le lot (règle `importEventKey`).
- Recalcul : semaine, mois, position dans le calendrier et activité hebdomadaire sont dérivés de la date à l'affichage (`capsuleDate`, `seasonCalendar`, `weeklyActivity`). Les heures collectives du club ne sont pas modifiées et restent distinctes des heures personnelles.

## Rollback

Code : `git revert` du commit ESG-0038 sur `main` (déploiement automatique), ou retour à la branche `rollback/pre-esg-0038`.
Données : un import de dates ne modifie que `learned_on` ; l'état avant import est la colonne Date du fichier exporté le 07/12/2026.
