# ESGRIMA — Sprint 1.1 — Presentes & Culture JJB — Note au DT

Statut : développé sur `recette`, testé en base UAT. Aucune migration PROD, aucun déploiement production.
Arbitrages intégrés : DEC-008 à DEC-014.

## 1. Format d'import du référentiel (direction éditoriale)

Administration → « Référentiel Culture JJB & Presentes ». Coller du **JSON** (tableau d'objets) ou du **CSV** (séparateur `;` ou `,`, première ligne = en-têtes). « Vérifier » liste les erreurs ligne par ligne ; seules les lignes valides sont importées. Une `external_key` déjà connue **met à jour** le contenu (enrichissement sans développement). Ne pas cocher « Marquer comme test » pour les contenus réels.

| Champ | Obligatoire | Règle |
|---|---|---|
| external_key | oui | identifiant stable : minuscules, chiffres, tirets, 2 à 80 caractères (ex. `voc-oss`) |
| category | oui | une des 13 valeurs ci-dessous |
| title | oui | titre court |
| teaser | non | accroche d'une ligne |
| body | oui | texte du cadeau (retours à la ligne conservés) |
| media_url | non | http(s) ; un lien YouTube est intégré en lecteur |
| source_label / source_url | non | crédit et lien source |
| tags | non | en CSV, valeurs séparées par `\|` ; en JSON, tableau |
| families | non | familles ciblées, libellés exacts : `Combat debout`, `Gardes`, `Passages de garde`, `Renversements`, `Contrôles et immobilisations`, `Transitions`, `Prises du dos`, `Évasions et défenses`, `Soumissions`, `Drills` |
| status | non | `brouillon` (défaut, invisible) ou `valide` (visible et offert) |

Catégories autorisées (`category`) : `anecdote` (Anecdotes) · `definition` (Définitions) · `vocabulaire` (Vocabulaire portugais) · `histoire` (Histoire du JJB) · `culture` (Culture brésilienne) · `arbitrage` (Arbitrage) · `explication` (Explications techniques) · `concept` (Concepts pédagogiques) · `livre` (Livres) · `video` (Vidéos) · `champion` (Portraits de champions) · `ressource` (Ressources pédagogiques) · `exceptionnel` (Cadeaux exceptionnels).

Exemple JSON valide :
```json
[
  {
    "external_key": "voc-oss",
    "category": "vocabulaire",
    "title": "Oss",
    "teaser": "Un mot, mille usages",
    "body": "Salut, accord, respect : on l'entend partout sur les tatamis.",
    "source_label": "ESGRIMA",
    "tags": ["salut", "tatami"],
    "families": [],
    "status": "valide"
  }
]
```

Exemple CSV valide (même contenu) :
```
external_key;category;title;teaser;body;source_label;tags;families;status
voc-oss;vocabulaire;Oss;Un mot, mille usages;"Salut, accord, respect : on l'entend partout sur les tatamis.";ESGRIMA;salut|tatami;;valide
```

## 2. Ce qui déclenche un cadeau

| Contribution | Cadeau | Modification ultérieure |
|---|---|---|
| Nouvelle expérience (étoiles dans une capsule) | 1 | aucun cadeau |
| Nouvelle ressource | 1 | — |
| Première note d'une vidéo | 1 | aucun cadeau |
| Nouvelle capsule créée individuellement | 1 | aucun cadeau |
| Import massif de capsules (DEC-010) | 1 pour tout l'import | répétition de l'opération : aucun doublon |
| Première évaluation globale d'une séance (DEC-011) | 1 | aucun cadeau |

Le serveur vérifie que la contribution existe et appartient à l'utilisateur ; une clé d'événement unique empêche tout doublon.

## 3. Moteur de distribution

1. Jamais reçu, en commençant par ce qui n'a pas été consulté dans Culture JJB (DEC-009), puis la famille de la technique, puis une catégorie différente des 2 derniers cadeaux, puis hasard (effet de surprise).
2. Tout a été reçu (DEC-013) : catégorie variée, cadeau reçu le plus anciennement, hors 10 derniers reçus.
3. Petit référentiel : le plus ancien, catégorie variée. La distribution n'est jamais suspendue.
Un contenu ajouté au référentiel après épuisement est prioritaire (il n'a encore jamais été reçu). Vérifié en UAT sur un cycle complet.

Consulter un contenu dans Culture JJB ne vaut pas réception d'un cadeau.

## 4. Contenus de test (DEC-014)

La recette reste connectée à Supabase PROD. Triple protection :
- base : un utilisateur non-staff ne peut pas lire un contenu `is_test` ;
- moteur : un contenu de test n'est offert qu'à un compte staff **et** sur une demande explicite de la recette ;
- application : sur `esgrima.everboarding.fr`, les contenus de test ne sont jamais affichés ni demandés.
Le compte Élève ne voit donc jamais les contenus de test, y compris en recette : les tests Presentes avec contenus de test se font avec un compte Admin/Dirigeant.

## 5. Cadeaux exceptionnels — 3 propositions à arbitrer (non implémentées)

1. **Vidéo Hazumi déjà autorisée** : lien vers une vidéo Hazumi pour laquelle l'autorisation existe déjà (aucune copie, aucun nouveau droit, aucune modification de Hazumi).
2. **Fiche pédagogique Everboarding** : un PDF d'une ressource pédagogique Everboarding (ex. « Apprendre un mouvement en 3 temps »), offert à la 10e contribution.
3. **Déblocage ESGRIMA** : un élément propre à ESGRIMA (thème visuel saisonnier, badge « collection complète » d'une catégorie).

Les trois passent par le champ `category = exceptionnel` du référentiel ; seule la règle d'attribution (ex. « à la 10e contribution ») demanderait un développement, après validation.

## 6. Points restants à arbitrer

- Contextes d'expérience : Cours, Drill, Randori, Compétition (aucun n'est présélectionné, DEC-012). Faut-il ajouter « Open mat » ou « Cours particulier » (« etc. » dans DEC-012) ? Cela demanderait une migration additive.
- Favoris : disponibles sur les cadeaux reçus (Presentes). Pas de favori dans Culture JJB pour l'instant (sinon un favori pourrait concerner un cadeau jamais reçu). À confirmer.

## 7. Bloquants

- Migrations `20261205120000`, `20261205140000`, `20261205160000` : appliquées en UAT ; PROD vérifiée en lecture seule (aucun objet Sprint 1.1 présent, données préservées : 39 capsules, 1 expérience, 1 ressource, 1 séance) ; migrations additives et compatibles avec la version en production. Application en PROD sur autorisation explicite.
- Variables Vercel Preview : action Val (code email).
- Test smartphone réel : dès que la recette est accessible.
