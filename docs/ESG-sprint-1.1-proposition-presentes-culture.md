# ESGRIMA — Sprint 1.1 — Proposition CC pour arbitrage DT / PO
## ESG-017 à ESG-021 : Culture JJB et « Presentes » (non implémenté, en attente de validation)

### Principe proposé
Une seule brique de contenu sert les deux usages : un **référentiel de contenus courts** (`esg_gift_catalog`)
alimente à la fois les **Presentes** (surprise reçue après une contribution) et la **Culture JJB**
(magazine à feuilleter). Un contenu découvert en cadeau rejoint la collection personnelle.

### Modèle de données (simple, extensible sans développement)
- `esg_gift_catalog` : id, kind (anecdote, definition, vocabulaire_pt, livre, explication, concept,
  culture, arbitrage, video, champion, ressource, fonctionnalite), title, body (markdown court),
  media_url, source_label, source_url, tags text[], technique_families text[], status
  (brouillon / validé DT), weight, created_at. Lecture membres, écriture staff (Admin = Dirigeant).
- `esg_gift_events` : owner_id, event_key unique (ex. `experience:<uuid>`, `resource:<uuid>`,
  `video_rating:<uuid>`), gift_id, created_at, opened_at, favorite. La clé unique garantit
  qu'une même action enregistrée deux fois ne produit qu'un seul cadeau.
- Fonction `esg_grant_gift(event_key, technique_id)` (security definer, contrôle d'appartenance) :
  tire un contenu **validé** jamais reçu par l'utilisateur, en privilégiant la famille de la
  technique ; si tout a été reçu, autorise la répétition du moins récemment reçu.

### Déclencheurs (liste évolutive, table de configuration)
Enregistrement d'une expérience, ajout d'une ressource, évaluation d'une vidéo, évaluation d'une
séance, création / finalisation d'une capsule. Proposition de garde-fou anti-saturation :
**au plus 1 cadeau par jour et par déclencheur** (à valider PO).

### Expérience utilisateur
- Après l'action : petite boîte qui apparaît en bas d'écran (« Um presente pra você 🎁 »),
  toucher = animation d'ouverture courte, ou « plus tard » (reste dans la collection, badge).
- Collection « Meus presentes » : historique, favoris, filtres par catégorie, lien vers la capsule
  ou la ressource associée.
- Pas de points, pas de classement, pas de niveaux.

### ESG-021 — cadeaux exceptionnels, options
| Option | Intérêt | Complexité | Impact autres applis |
|---|---|---|---|
| Lien vers une ressource publique Hazumi (page, vidéo) | Fort, transversal judo / JJB | Faible (simple lien) | Aucun |
| Débloquer une fonctionnalité ESGRIMA (ex. thème saisonnier, export PDF de capsule) | Moyen | Moyenne | Aucun |
| Accès à un module Hazumi / Academy réservé | Fort | Élevée | **Modifie les habilitations mutualisées → autorisation PO requise** |
| Support pédagogique Everboarding (PDF, fiche) | Moyen | Faible | Aucun |
Recommandation CC : options 1, 2 et 4 dans un premier temps ; option 3 uniquement après accord.

### Contenus
Le référentiel initial (100 contenus) est sous direction éditoriale du DT. CC fournit l'outil
d'administration et un fichier d'import ; les contenus d'histoire, d'arbitrage et les références
externes sont vérifiés avant passage au statut « validé ».
