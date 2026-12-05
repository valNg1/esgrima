# ESGRIMA — Sprint 1.1 — Presentes & Culture JJB — Note au DT

Statut : développé sur `recette`, base **UAT uniquement**. Aucune migration PROD, aucun déploiement production.

## 1. Format d'import du référentiel (ESG-019)

Administration → « Référentiel Culture JJB & Presentes » : coller du **JSON** (tableau d'objets) ou du **CSV** (séparateur `;` ou `,`, première ligne = en-têtes). « Vérifier » affiche les erreurs ligne par ligne ; seules les lignes valides sont importées. Une `external_key` existante **met à jour** le contenu (enrichissement sans développement).

| Champ | Obligatoire | Règle |
|---|---|---|
| external_key | oui | minuscules, chiffres, tirets (2–80) ; identifiant stable, ex. `voc-oss` |
| category | oui | anecdote, definition, vocabulaire, histoire, culture, arbitrage, explication, concept, livre, video, champion, ressource, exceptionnel |
| title | oui | titre court affiché |
| teaser | non | accroche (1 ligne) |
| body | oui | texte du cadeau (retours à la ligne conservés) |
| media_url | non | http(s) ; YouTube affiché intégré |
| source_label / source_url | non | crédit et lien source |
| tags | non | liste séparée par `\|` en CSV, tableau en JSON |
| families | non | familles de techniques (ex. `Soumissions\|Gardes`) pour cibler le cadeau |
| status | non | `brouillon` (défaut, invisible) ou `valide` (visible et offert) |

Exemple CSV :
```
external_key;category;title;teaser;body;families;status
voc-oss;vocabulaire;Oss;Un mot, mille usages;Salut, accord, respect…;;valide
```

## 2. Moteur d'attribution (ESG-018/019)

- Un cadeau par **nouvelle** contribution : nouvelle expérience, nouvelle ressource, **première** note d'une vidéo, nouvelle capsule. Modifier une évaluation, un avis ou une capsule n'en donne pas (clé d'événement unique, contrôlée en base).
- La contribution doit exister et appartenir à l'utilisateur (vérifié côté serveur).
- Priorité : jamais reçu → famille de la technique concernée → catégorie différente des 2 derniers cadeaux → hasard.
- Proposition « ouvrir maintenant / plus tard », bulle discrète, aucune interruption ; une erreur du moteur ne bloque jamais la contribution.

**Règles proposées quand tout a été reçu (à arbitrer DT/PO)** — implémenté par défaut en recette :
1. Redonner le cadeau reçu il y a le plus longtemps, hors 10 derniers.
2. Si le référentiel est trop petit : le moins récemment reçu.
Alternatives : ne plus rien offrir et afficher « collection complète » ; ou réserver une catégorie « exceptionnel » comme récompense de complétion.

## 3. Points à challenger avant validation PO

- **ESG-020** : livré = « À découvrir » / « Déjà ouverts ». Favoris, filtres par catégorie et vue « collection » (x/100 par catégorie) non développés — proposition : filtres + compteur de collection seulement (pas de favoris, Culture JJB jouant déjà ce rôle).
- **Culture JJB** : lire un contenu dans Culture JJB ne le compte pas comme « reçu ». À confirmer (sinon le moteur offrirait des contenus déjà lus).
- **Import en masse de capsules** : aucune attribution (seule la création unitaire en donne). À confirmer.
- **« Évaluation d'une séance »** : pas de fonction dédiée ; assimilée à l'évaluation d'expérience. À confirmer.
- **Réutilisation du dernier contexte** : le contexte est toujours visible et modifiable avant/après la note ; biais analytique possible si l'élève ne le change pas. Proposition : afficher « contexte repris de ta dernière note » pendant la première seconde.
- **ESG-021 — exemples de cadeaux exceptionnels à valider avant implémentation** : (a) une vidéo Hazumi déjà autorisée en lien (pas de copie, pas de nouveau droit) ; (b) une fiche pédagogique Everboarding en PDF ; (c) un déblocage ESGRIMA (thème saisonnier, badge de collection). Aucun accès ni habilitation Hazumi modifiés.

## 4. Contenus de test

13 contenus `[TEST] …` (un par catégorie), `is_test = true`, clés `test-*-01`, en UAT uniquement, signalés « Contenu de test » à l'écran. Les contenus de production seront fournis/validés par le DT.

## 5. Bloquants recette / production

- Migrations `20261205120000` et `20261205140000` : UAT seulement ; PROD nécessite une autorisation explicite.
- Vercel : variables Supabase à étendre au scope Preview (action Val, code email) ou recette à pointer sur UAT.
- Test smartphone réel de l'ajout vidéo : dès que la recette est accessible.
