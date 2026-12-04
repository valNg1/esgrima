# ESGRIMA — Apprendre, pratiquer, transmettre

Application de progression en Jiu-Jitsu brésilien : bibliothèque technique personnelle, référentiel externe,
correspondances, journal d'entraînement, préparation des cours, pilotage de saison, cartographie des enchaînements.

- Production : https://esgrima.everboarding.fr
- Backend : Supabase socle Everboarding PROD (`tjcydtzgfojtdywnwkfb`), UAT (`dyxtnsfhpzhnlhvzddfh`)
- Pilotage : ADM, projet `esgrima`, clé `ESG`
- Référence technique : Hazumi (stack et conventions reprises, aucune modification de la source)

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Supabase · Vitest + Testing Library · Vercel

## Isolation

Toutes les données ESGRIMA sont dans des tables `public.esg_*` protégées par RLS :
- un utilisateur n'accède à ESGRIMA que s'il figure dans `esg_members` ;
- données personnelles (techniques, journal, saison, enchaînements, actions) : propriétaire uniquement, lecture staff ;
- référentiel : lecture membres, écriture staff ; cours : gérés par le staff, visibles des élèves une fois « Prêt » ;
- rôles `admin` et `dirigeant` = mêmes habilitations ; `eleve` = espace personnel.

Les comptes sont mutualisés avec le socle Everboarding : ESGRIMA ne crée ni ne réinitialise aucun mot de passe.

## Développement

```bash
cp .env.example .env.local   # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (clé publique)
npm ci
npm run test
npm run build
```

Migrations : `supabase/migrations/` (appliquées UAT puis PROD).
