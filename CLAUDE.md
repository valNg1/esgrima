# ESGRIMA — règles de développement

- Stack et conventions identiques à Hazumi (voir README) ; ne jamais modifier le repo Hazumi depuis ce projet.
- TDD obligatoire : tests (Vitest/RTL) avant le code ; `npm run test`, `npm run lint` et `npm run build` avant tout push.
- Données : uniquement les tables `esg_*`, toutes les requêtes via `src/lib/api.ts` / `src/lib/supabase.ts`.
- Toute migration : appliquer en UAT, vérifier la RLS, puis PROD ; rollback documenté en tête de fichier.
- Aucun secret dans Git (seules les clés publiques Supabase sont injectées via variables Vercel).
- Notes originales du PO : toujours conservées à l'identique ; toute interprétation incertaine est signalée « À valider ».
- Ne jamais attribuer automatiquement un niveau de maîtrise.
- Suivi des évolutions dans l'ADM, numérotation ESG-0001, ESG-0002…
