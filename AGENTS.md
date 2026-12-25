# ESGRIMA — règles de développement

- Stack et conventions identiques à Hazumi (voir README) ; ne jamais modifier le repo Hazumi depuis ce projet.
- TDD obligatoire : tests (Vitest/RTL) avant le code ; `npm run test`, `npm run lint` et `npm run build` avant tout push.
- Données : uniquement les tables `esg_*`, toutes les requêtes via `src/lib/api.ts` / `src/lib/supabase.ts`.
- Toute migration : appliquer en UAT, vérifier la RLS, puis PROD ; rollback documenté en tête de fichier.
- Aucun secret dans Git (seules les clés publiques Supabase sont injectées via variables Vercel).
- Notes originales du PO : toujours conservées à l'identique ; toute interprétation incertaine est signalée « À valider ».
- Ne jamais attribuer automatiquement un niveau de maîtrise.
- Suivi des évolutions dans l'ADM, numérotation ESG-0001, ESG-0002…

## Pont GitHub → ADM (obligatoire pour toute IA)

Chaque commit sur `main` se termine par ces lignes, lues automatiquement par l'ADM :

```
ADM: GO DEV ESG-0000
PO: "phrase exacte du PO"
Outil: chatgpt | codex | claude-code | val
```

- Commandes : `NEED adm/needs/<nom>.md`, `GO DEV <clé>`, `GO PROD <clé>`, `VALIDÉ <clé>`, `REFUSÉ <clé> : motif`, `BUG <clé> : description`. Une commande par ligne, plusieurs lignes possibles.
- Nouvelle demande du PO : créer d'abord la fiche depuis `adm/needs/_MODELE.md`, la pousser avec `NEED`, puis récupérer (`git pull`) les clés que le pont écrit dans la fiche. Ne jamais inventer une clé.
- Retouche simple : fiche `type: us`, avec la seule section US.
- Clé inconnue ou ambiguë : demander au PO quelle US est concernée.
- Ne jamais écrire `VALIDÉ` ou `REFUSÉ` sans phrase explicite du PO, recopiée telle quelle dans `PO:`. « Pousse » vaut `GO PROD`, pas `VALIDÉ`.
- `GO PROD` ne marque l'US livrée qu'après preuve du déploiement. « Livré » ne vaut jamais « validé ».
- Aucune modification de production (code, base, fonction) hors Git : toute migration ou fonction appliquée a son fichier, du même nom, dans le dépôt.
- Dépôt public : aucune donnée personnelle, de santé ou secrète dans les fiches et les commits.
