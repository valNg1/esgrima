# ESG-0103 — MVP : onboarding, authentification et persistance — parcours de recette

Statut : **préparé par le développeur, non exécuté de bout en bout** (réseau du poste de développement bloqué vers Supabase, pas de boîte e-mail de test lisible). Aucune validation PO n'est donnée par ce document.
Exécutants : DT (technique) puis PO (UAT). Support : PC et mobile (iPhone/Android).

## 0. Garde-fous et état de départ

| Élément | Valeur attendue |
|---|---|
| Inscriptions (`esg_settings.signup_enabled`) | `false` par défaut : écran « pas encore ouvertes » ; aucun nouvel accès |
| Bêta privée (`esg_settings.beta_private`) | `true` par défaut (et si le réglage est absent) |
| Migrations PROD (dans l'ordre) | 20261212180000, 20261212190000, 20261212200000 — **à appliquer uniquement après validation DT** |
| Rollback | en tête de chaque fichier ; aucune donnée métier modifiée par les migrations |
| Sauvegarde avant PROD | `select adm.adm_backup_take('avant ESG-0103')` (ou export Supabase) — à tracer dans l'ADM |

Référence de non-régression PROD relevée le 12/12/2026 avant migration (à re-mesurer après, résultats identiques attendus) :
28 comptes d'authentification ; 3 membres (admin, dirigeant, élève) ; 2 liens de comptes de démonstration ; techniques 55 ; séances 28 ; évaluations 55 ; correspondances 30 ; référentiel 177 ; chaînes 15 ; expériences 2 ; ressources 2 ; volumes hebdo 13 ; profil praticien 1 ; instantanés 2.
Vue du compte admin et du compte élève de démonstration (partage autorisé) : 55 techniques, 28 séances, 55 évaluations, 30 correspondances chacun. Vue du dirigeant : 55 techniques, 28 séances, 0 évaluation.

Ouverture pour la recette (SQL éditeur Supabase PROD, par le DT) :
```sql
update public.esg_settings set value = 'true'::jsonb where key = 'signup_enabled';
insert into public.esg_invite_codes (code, label, max_uses, expires_at)
values ('RECETTE-A-0001', 'Recette compte A', 1, now() + interval '2 days'),
       ('RECETTE-B-0001', 'Recette compte B', 1, now() + interval '2 days');
```
Prérequis hors développement (DT/PO) : SMTP personnalisé configuré, `https://esgrima.everboarding.fr/**` dans les URL de redirection Auth, deux boîtes e-mail de test lisibles (A et B).

## 1. Les 12 tests

Comptes de test : **A** et **B** (deux e-mails distincts, deux navigateurs distincts).

| # | Test | Étapes | Résultat attendu |
|---|---|---|---|
| 1 | Inscription + confirmation e-mail | PC : /inscription, saisir nom, e-mail A, mot de passe ≥ 8 car., code RECETTE-A-0001. Ouvrir la boîte A. Cliquer le lien. Refaire sur mobile avec B. | Message « e-mail de confirmation envoyé ». **E-mail effectivement reçu** (noter heure d'envoi et de réception, expéditeur, lien vers esgrima.everboarding.fr). Après clic : connexion, rôle **Élève**, accueil affiché, profil combattant créé. Un code réutilisé ou erroné est refusé avec message clair. |
| 2 | Connexion | Se déconnecter puis se connecter avec A (PC) et B (mobile). | Accès à l'accueil. Mauvais mot de passe : « Identifiants incorrects ». |
| 3 | Enregistrer un entraînement | A : Entraînement → enregistrer une séance (date, durée, techniques). | La séance apparaît dans le journal de A. |
| 4 | Évaluer une technique | A : Techniques → noter facilité / efficacité / préférence d'une fiche. | Étoiles enregistrées ; couleur du damier mise à jour. |
| 5 | KPI et progression | A : Accueil et Progression. | Heures, séances, niveau, radar cohérents avec les saisies de A uniquement (1 séance, 1 évaluation). |
| 6 | Fermeture / réouverture | Fermer l'onglet / l'application, rouvrir. | Session conservée ; séance, évaluation, KPI identiques. |
| 7 | Déconnexion / reconnexion | Menu profil → Déconnexion, se reconnecter. | Mêmes données. |
| 8 | Autre navigateur | Se connecter avec A depuis un autre navigateur/appareil. | Mêmes données, sans aucune saisie préalable en local (aucun stockage local comme source de vérité). |
| 9 | Réinitialisation du mot de passe | /mot-de-passe-oublie avec e-mail A. Ouvrir l'e-mail reçu, suivre le lien, saisir un nouveau mot de passe. Se reconnecter avec. | **E-mail reçu**. Lien → /nouveau-mot-de-passe. « Mot de passe modifié ». L'ancien mot de passe ne fonctionne plus. Même message affiché pour un e-mail inconnu (pas de fuite d'existence). Lien expiré/rejoué : « Lien invalide ou expiré ». |
| 10 | Isolation A / B | Avec B : parcourir techniques, séances, évaluations, journal, progression. Puis SQL de contrôle (§2). | B ne voit **aucune** donnée de A, et réciproquement. Seul le référentiel et la bibliothèque enseignée (partagée par conception) sont communs. |
| 11 | Persistance après redéploiement | Le DT redéploie le projet Vercel `esgrima` (nouveau déploiement). Se reconnecter avec A. | Données identiques (elles sont en base, pas dans le déploiement). |
| 12 | Suppression du compte de test | B : Menu profil → Mon compte → taper SUPPRIMER → Supprimer définitivement. | Redirection vers la connexion. Reconnexion impossible (compte supprimé si créé par ESGRIMA et sans données Hazumi/ADM). Données de B absentes (§2). Compte et données de A intacts. Pour un compte ayant aussi des droits Hazumi/ADM : seules les données ESGRIMA sont supprimées, le compte et ses autres accès sont préservés. |

Après les 12 tests : supprimer A (même procédure), remettre `signup_enabled` à `false`, désactiver les codes restants.

## 2. Requêtes SQL de contrôle (éditeur Supabase PROD, lecture seule)
```sql
-- isolation : aucune donnée de A visible dans les lignes de B et inversement
select owner_id, count(*) from public.esg_sessions where owner_id in ('<ID_A>','<ID_B>') group by 1;
select user_id, count(*) from public.esg_technique_assessments where user_id in ('<ID_A>','<ID_B>') group by 1;
-- rôle attribué
select user_id, role, display_name from public.esg_members where user_id in ('<ID_A>','<ID_B>');
-- codes consommés
select code, used_count, max_uses, active from public.esg_invite_codes where code like 'RECETTE-%';
-- après suppression de B
select (select count(*) from public.esg_members where user_id='<ID_B>') membres,
       (select count(*) from public.esg_sessions where owner_id='<ID_B>') seances,
       (select count(*) from auth.users where id='<ID_B>') compte_auth;
-- non-régression : recompter les tables esg_* et comparer à la référence du §0
```

## 3. Preuves déjà obtenues (base UAT dyxtnsfhpzhnlhvzddfh, tests SQL avec retour arrière, 12/12/2026)
- E-mail non confirmé, code invalide / absent / réutilisé : refusés. Rôle attribué : `eleve` uniquement.
- Réglages absents : `{enabled: false, invite_required: true}` (fermé et bêta privée par défaut). `esg_claim_membership` après fermeture : `signup_closed`.
- Isolation : un compte ne lit aucune donnée d'un autre (0 ligne), ne peut pas écrire au nom d'un autre, ne peut pas se promouvoir admin, ne lit pas `esg_settings` ni `esg_invite_codes`, ne peut pas insérer de code.
- Rôle `anon` : permission refusée sur `esg_claim_membership`, `esg_delete_my_account`, `esg_create_invite`, `esg_has_other_app_data`, `esg_settings`, `esg_invite_codes` ; seule `esg_signup_mode` est publique.
- Suppression d'un compte ayant aussi des données d'une autre application : données ESGRIMA supprimées, compte d'authentification et données de l'autre application **intacts** ; métadonnées `app` / `invite_code` retirées (pas de ré-adhésion automatique). Compte ESGRIMA seul : compte supprimé.
- Consommation d'un code à usage unique par deux comptes : un seul accepté, le second refusé (`invalid_invite`), compteur = 1. Verrou de ligne `for update` ; **le test n'a pas pu être exécuté en parallélisme strict** (les deux appels ont été sérialisés par l'outil) — à rejouer par le DT avec deux sessions simultanées si ce point est jugé bloquant.
- Front : 894 tests, lint, tsc, build OK.

## 4. Non prouvé à ce jour
Réception réelle des e-mails (SMTP), parcours HTTP de bout en bout PC/mobile, connexion depuis un autre navigateur, persistance après redéploiement, non-régression des connexions Hazumi/ADM, limitation de débit des tentatives de code (assurée uniquement par l'API Supabase), protection contre les mots de passe compromis (désactivée dans Supabase Auth, réglage DT).
