# ESG-0103 — Runbook de mise en production du MVP (préparé le 14/12/2026, NON exécuté)

## État préparé
- Branche `prod-esg-0103` (issue de `main`, sans garde-fous UAT) : inscription sans code (beta_private pilotable), plafond horaire, redirections propres à ESGRIMA. Tests 904/904, tsc, lint, build OK.
- Sauvegarde PROD : schéma `esg_bak_20261214` (25 tables esg_*, 508 lignes, comptage identique à la source, RLS activée, aucun accès API).

## Ordre d'exécution (après feu vert des contrôles 1 et 4)
1. Migrations PROD dans l'ordre : 20261212180000, 20261212190000, 20261212200000, 20261214160000. Réglages après migration : signup_enabled = false (défaut), beta_private = true (défaut, y compris si absent).
2. Re-mesurer la base de non-régression (voir recette) : 28 comptes, 3 membres, 55 techniques, 28 séances, 55 évaluations, visibilité par rôle identique.
3. Fusion `prod-esg-0103` → `main`, déploiement Vercel `esgrima`, preuve par statut de commit.
4. Compte de test PROD : ouverture contrôlée AVEC code d'invitation (signup_enabled = true, beta_private = true), parcours complet (inscription, e-mail, activation, connexion, saisie, déconnexion/reconnexion, isolation, réinitialisation), puis suppression du compte de test.
5. Ouverture publique (beta_private = false) : décision explicite DT/PO, après succès du 4.

## Rollback
- Front : rétablir le déploiement Vercel précédent (commit `62af614`).
- Base : chaque migration porte son rollback en en-tête ; `update esg_settings set value='false' where key='signup_enabled'` ferme immédiatement les inscriptions.
- Données : restauration depuis `esg_bak_20261214` (tables esg_* identiques à l'avant-migration).

## Pré-requis hors code (DT) — bloquants
- Auth PROD (projet tjcydtzgfojtdywnwkfb) : SMTP OVH configuré ; Redirect URLs : ajouter `https://esgrima.everboarding.fr/**` sans toucher à la Site URL ni aux modèles (Hazumi, ADM, NRJ, Davidson, Compostel).
