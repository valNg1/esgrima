# ESG-0103 — Redirections des e-mails d'authentification (activation, réinitialisation)

## Constat (recette PO du 14/12)
Inscription, SMTP OVH et réception de l'e-mail : OK. Après clic sur le lien d'activation, l'utilisateur arrive sur compostel.fr.

## Cause
Le projet Supabase UAT (« Compostelle ») est partagé : sa **Site URL** est celle de Compostel. Supabase n'honore `emailRedirectTo` / `redirectTo` que si l'URL fournie correspond à une entrée de la liste **Redirect URLs** ; sinon il retombe sur la Site URL. L'URL de la préversion ESGRIMA n'est pas dans cette liste.
Le code ESGRIMA envoie bien l'URL ESGRIMA (`src/lib/appUrls.ts`) : le correctif est une configuration, pas du code.

## Correctif (Auth → URL Configuration du projet UAT dyxtnsfhpzhnlhvzddfh) — à faire par le DT/PO
Garder la Site URL actuelle (Compostel) inchangée. AJOUTER à Redirect URLs, sans rien retirer :
- `https://esgrima-git-uat-esg-0103-hazumi1.vercel.app/**`
- `https://esgrima-*-hazumi1.vercel.app/**` (autres préversions ESGRIMA)
Quand ESGRIMA passera en production sur son propre projet Auth ou sur un projet partagé : `https://esgrima.everboarding.fr/**`.

## Mécanisme par application (architecture Everboarding mutualisée)
- Chaque application fournit sa propre URL de retour ; la Site URL reste celle de l'application « historique » du projet.
- ESGRIMA : `VITE_APP_URL` (optionnelle) sinon origine courante ; activation → `/`, réinitialisation → `/nouveau-mot-de-passe`.
- Convention : une entrée de liste blanche par application (`https://<app>…/**`). Aucune modification des modèles d'e-mail ni de la Site URL n'est nécessaire, donc Compostel et les autres applications ne sont pas touchées.
- Variante possible (non retenue, modifie un réglage global) : modèle d'e-mail conditionné par `{{ .Data.app }}`.

## Vérification après correction
1. Nouvelle inscription sur la préversion → clic sur le lien → arrivée sur la préversion ESGRIMA, session ouverte, accès activé.
2. « Mot de passe oublié » → lien → `/nouveau-mot-de-passe` sur ESGRIMA.
3. Contrôle de non-régression : inscription et réinitialisation sur Compostel renvoient toujours vers compostel.fr.
