# ESGRIMA — Sprint 1.3 — Emplacements des visuels (pour le DT)

Les visuels originaux sont intégrés sans développement :
1. Déposer le fichier (WebP conseillé, 1600 px de large, < 300 Ko) dans `public/visuals/`.
2. Renseigner son chemin dans `src/lib/visuals.ts`.

| Emplacement | Écran | Format conseillé |
|---|---|---|
| `home-hero` | Accueil, bandeau immersif | portrait/paysage, sujet à droite, 1600×1000 |
| `capsule-cover` | Capsule sans vidéo | 1600×900 |
| `parcours-cover` | Réserve Mon parcours | 1600×900 |
| `culture-cover` | Culture JJB, couverture | 1600×1000, traitement sépia appliqué |
| `presentes-cover` | Réserve Presentes | 1200×1200 |
| `login-hero` | Connexion (ordinateur) | 1600×2000 |
| `FAMILY_VISUALS['Soumissions']`, etc. | Vignettes de révision, capsules d'une famille | 800×500 |

Tant qu'un emplacement est vide : composition graphique (carbone, motif losange or, emblème 柔). Aucune image tierce n'est utilisée.
Culture JJB : un contenu dont `media_url` est une image (.jpg/.png/.webp) l'utilise comme visuel de carte.
Capsule : la miniature de la première vidéo YouTube rattachée sert de couverture.
