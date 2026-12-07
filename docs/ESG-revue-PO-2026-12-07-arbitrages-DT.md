# ESGRIMA — Revue PO du 07/12/2026 — Arbitrages techniques soumis au DT

Rédigé par Claude Code le 07/12/2026. Statut : **à arbitrer** (aucune de ces propositions n'est appliquée).
Données réelles constatées en PROD au 07/12/2026 (comptes Admin et Élève liés) : 24 séances, 61 h ; 39 techniques pratiquées ; **0 technique avec vidéo sur sa fiche** (1 seule avec une vidéo dans « Mes ressources ») ; 2 expériences, une seule note générique (4/5) ; aucune note d'efficacité, de difficulté ou de préférence ; 10 familles, 19 positions de départ distinctes dans la bibliothèque ; 11 semaines avec au moins une séance (22/09 → 05/12).

---

## ARB-01 — Reprise des points historiques et premières expérimentations

**Constat.** Barème cible : 10 pts/h ; 20 pts à la première expérimentation ; +30 à la validation complète (technique créée, vidéo, efficacité ≥ 4/5) ; 10 pts par consolidation réussie à une autre date. Le PO exige les trois conditions pour accumuler des points techniques. Aujourd'hui, aucune technique ne remplit la condition « vidéo » et aucune note d'efficacité n'existe : appliqué strictement et rétroactivement, le barème retirerait **tous** les points techniques (Admin : de 1 420 à 610 points, de Prospect à Contender II).

**Proposition recommandée — « acquis historiques figés, règle stricte pour l'avenir ».**
1. Une date de bascule D (mise en production du nouveau calcul).
2. Points historiques : toute première pratique et toute consolidation datées **avant D** conservent leurs 20 / 10 points, affichés à part (« acquis historiques »), recalculés à partir des données existantes, jamais inventés ni stockés.
3. Après D : 20 points à la première expérimentation d'une technique **créée et documentée par une vidéo** ; +30 lorsque une expérience reçoit une **efficacité ≥ 4/5** (une seule fois par technique) ; consolidation : 10 points par nouvelle date d'expérience réelle sur une technique acquise.
4. Pas de double comptage : une technique déjà créditée de 20 points historiques ne peut recevoir que le +30 ; le bonus est unique par technique.
5. L'ancienne note générique n'est jamais convertie en efficacité ou préférence.

**Alternatives.** (B) Strict rétroactif : respecte les conditions mais efface les acquis (−790 points pour le PO). (C) Tout conserver sans conditions : contraire à la décision PO. (D) Variante de A où les 20 points post-D exigent aussi l'efficacité ≥ 4 (alors 50 points d'un coup) : plus simple, mais rend la « première expérimentation » non récompensée tant que la technique n'est pas maîtrisée.

**Impacts.** Statut du PO inchangé à la bascule (Prospect). Aucun recul pour les membres. Affichage : capital = acquis historiques + points courants.
**Risques.** Date de bascule à communiquer ; la vidéo doit pouvoir venir de la fiche OU de « Mes ressources » liées (à confirmer).
**Coûts.** 0 €.
**Migration.** Oui pour les trois notes : `esg_experiences` + `efficacy`, `difficulty`, `preference` (smallint 1–5, nullables, colonne `rating` conservée intacte). Aucune donnée existante modifiée. Rollback : suppression des trois colonnes.
**Décision attendue.** Option A ou D ; date D ; source vidéo acceptée (fiche seule ou fiche + Mes ressources) ; autorisation de la migration.

---

## ARB-02 — Formules du radar des cinq dimensions

Principes : scores 0–100 calculés à la volée, aucune donnée stockée ; **« données insuffisantes »** affiché à la place d'un score lorsque la source est vide (jamais 0 par défaut) ; aucune incidence sur le statut.

| Dimension | Source | Formule proposée | Période | Insuffisant si |
|---|---|---|---|---|
| Expérience | Heures personnelles (Journal, comptes liés, hors heures collectives) | 100 × √(min(1, H / 2 500)) | Cumul | aucune séance |
| Technicité | Techniques pratiquées P et acquises A (ARB-01) | 100 × √(min(1, (P + A) / 300)) | Cumul | aucune technique pratiquée |
| Régularité | Semaines avec séance | 100 × (0,6 × part des semaines ≥ 1 séance + 0,4 × part des semaines ≥ 2 séances) | 12 dernières semaines (ou depuis la 1re séance si < 12) | moins de 4 semaines d'historique |
| Maîtrise | Notes d'efficacité + consolidations | 100 × (0,7 × moyenne((efficacité−1)/4) × min(1, n évaluées / 10) + 0,3 × min(1, consolidations / P)) | Dernière note par technique | aucune note d'efficacité |
| Polyvalence | Familles et positions des techniques pratiquées | 100 × (0,6 × familles couvertes / 10 + 0,4 × positions couvertes / positions de référence) | Cumul | aucune technique pratiquée |

Racine carrée sur Expérience et Technicité : progression lisible pour un débutant sans saturer (100 h → 20 ; 450 h → 42 ; 1 000 h → 63 ; 2 500 h → 100, alignés sur les heures JJB de référence).

**Simulations.**

| Profil | Exp. | Tech. | Régul. | Maîtrise | Polyv. |
|---|---:|---:|---:|---:|---:|
| PO réel (61 h, 39 pratiquées, 0 acquise, 11 semaines actives) | 16 | 36 | ≈ 70 (à recalculer sur 12 semaines) | données insuffisantes | 100 |
| Nouveau membre (2 séances, 2,5 h, 1 technique) | 3 | 6 | données insuffisantes | données insuffisantes | 8 |
| Simulation « ceinture bleue » (450 h, 60 pratiquées, 30 acquises, efficacité moyenne 3,8, 40 consolidations, 2 séances/semaine) | 42 | 55 | 100 | ≈ 53 | selon couverture |

**Point d'attention Polyvalence.** Mesurée contre la bibliothèque du club (39 techniques), elle sature vite (PO = 100). Recommandation : référentiel fixe de positions (liste à valider par le PO) plutôt que la bibliothèque.
**Migration.** Aucune pour Expérience, Technicité, Régularité, Polyvalence ; Maîtrise dépend de la migration ARB-01.
**Coûts.** 0 €. **Décision attendue.** Validation des formules, des références (2 500 h, 300, liste de positions) et de l'affichage « données insuffisantes ».

---

## ARB-03 — Catalogue des vingt récompenses et architecture des avatars

**Catalogue proposé** (I coiffure · II équipement · III attribut esthétique · IV tenue ; chaque attribut débloqué reste sélectionnable, jamais imposé ; variantes masculines/féminines pour les coiffures) :

| Statut | I — Coiffure | II — Équipement | III — Attribut esthétique | IV — Tenue |
|---|---|---|---|---|
| Contender | Coupe courte dégradée / carré court | Sac de sport ESGRIMA | Bandeau de sport | Rashguard noir manches courtes |
| Prospect | Cheveux très courts / tresses plaquées | Serviette d'épaule et gourde | Moustache ou barbe courte (facultatives) / boucles d'oreilles discrètes | Kimono blanc |
| Prelim | Crâne rasé / queue de cheval haute | Strap de doigts | Oreilles de combattant (facultatives) | Rashguard vert et jaune |
| Main Card | Undercut / box braids | Casque d'échauffement | Barbe longue (facultative) / mèche colorée | Kimono bleu marine |
| Top Contender | Man bun / chignon tressé | Médaille de compétition | Tatouage d'avant-bras stylisé (facultatif) | Kimono noir à broderies dorées |

Nouveau statut (dont Champion) : évolution majeure (orientation, expression, cadre et lumière), conforme à B5.

**Architecture.** Avatars SVG en calques, rendus localement : 7 têtes (M1–M4, F1–F3) × 3 orientations (face, trois-quarts, profil) ; teinte de peau et de cheveux par variables ; calques coiffure, pilosité, oreilles, expression (sourire, déterminé, sérieux), tenue, accessoire, chacun décliné par orientation. Récompenses déduites du capital de points (aucun stockage des déblocages). Persistance des choix : table `esg_avatars` (user_id, morphotype, peau, cheveux, forme de visage, coiffure, attributs portés), RLS propriétaire + comptes liés.

**Volume de ressources.** ≈ 21 têtes + 3 × (10 coiffures de base + 20 récompenses + 3 expressions) ≈ 120 à 150 éléments vectoriels de qualité « comic book ».
**Blocage signalé.** La planche validée n'a pas été transmise ; et la production de ces ressources à la qualité de la planche dépasse ce qui peut être dessiné de façon fiable en code SVG à la main. Besoin : la planche, puis soit les fichiers vectoriels source (illustrateur), soit la validation d'un style simplifié que je produis et soumets en planche de test.
**Migration.** Oui (`esg_avatars`). **Coûts.** 0 € si ressources fournies ou style simplifié ; coût d'illustration externe sinon (non engagé). **Décision attendue.** Catalogue ; source des ressources graphiques ; migration.

---

## ARB-04 — YouTube : configuration, synchronisation, quotas, coûts

**Architecture recommandée.**
- Clé YouTube Data API v3 créée par le PO, stockée en secret de fonction Supabase (jamais dans le navigateur ni dans GitHub).
- Fonction Supabase `youtube-sync` : identification d'une chaîne par URL, `@handle` (`channels.list forHandle`, 1 unité) ou nom (`search.list`, quota dédié de 100 recherches/jour) ; confirmation par l'utilisateur ; récupération des vidéos via la playlist « uploads » (`playlistItems.list`, 1 unité).
- Synchronisation horaire mutualisée par chaîne (pas par utilisateur) : `pg_cron` + `pg_net` de Supabase. Vercel Hobby ne permet qu'une exécution quotidienne : écarté.
- Quota : quota par défaut de 10 000 unités par jour ; synchronisation = 24 unités par chaîne et par jour, soit environ 400 chaînes suivies avant d'approcher la limite.
- Conservation : les métadonnées (titres, noms, miniatures) sont rafraîchies au plus tard tous les 30 jours ou supprimées, conformément aux règles YouTube ; aucune vidéo téléchargée ; lecture via le lecteur officiel intégré.
- Notifications : une nouveauté par utilisateur et par vidéo publiée **après** la date d'abonnement (pas de rafale d'anciennes vidéos), unicité (utilisateur, vidéo), état « consulté ».

**Tables (migration).** `esg_yt_channels` (partagée, identifiant permanent de chaîne), `esg_yt_videos` (dédoublonnées par identifiant YouTube), `esg_yt_follows` (personnelles, RLS), `esg_yt_news` (nouveautés et consultation, RLS).
**Coûts.** 0 € (quota gratuit, pg_cron inclus). **Risques.** Dépassement de quota (géré par file d'attente et journalisation), changement des conditions YouTube.
**Infrastructure nouvelle.** Fonction Supabase + tâche planifiée : à valider par le DT.

**Procédure PO (création de la clé).**
1. https://console.cloud.google.com → créer un projet « ESGRIMA ».
2. « API et services » → « Bibliothèque » → activer « YouTube Data API v3 ».
3. « Identifiants » → « Créer des identifiants » → « Clé API ».
4. Restreindre la clé : « Restrictions d'API » → YouTube Data API v3 uniquement.
5. Transmettre la clé par un canal sécurisé (jamais dans un ticket, un commit ou ce chat) ; elle sera enregistrée comme secret Supabase.

**Décision attendue.** Validation de l'architecture, des quatre tables, de la fonction et de la tâche horaire ; création de la clé par le PO.

---

# Suite — ordre DT du 07/12/2026 (soir)

## ARB-01 — appliqué en production (9c9a061)

Barème validé PO : +10 par heure ; 0 pour la création d'une technique ou l'ajout d'une vidéo ; **+100 par technique acquise** (une seule fois) ; +10 par consolidation réussie à une autre date.
Règles de reprise implémentées et testées (`src/lib/__tests__/pointsArb01.test.ts`) :
1. Bascule `SWITCH_DATE = 2026-12-07` (`src/lib/fighterConfig.ts`).
2. Pratiques datées avant la bascule : ancien barème conservé (20 par première pratique, 10 par nouvelle date), recalculé depuis les données, jamais stocké.
3. Acquisition : technique de la bibliothèque, `video_url` non vide **sur la fiche**, expérience **datée à partir de la bascule** avec efficacité ≥ 4. Une expérience ancienne dont on modifierait la note ne rend pas la technique acquise.
4. Technique historique devenue acquise : +80 (100 − 20 déjà attribués), jamais 100 de plus.
5. Consolidation réussie : technique acquise, autre date (≥ bascule, > date d'acquisition), efficacité ≥ 4 ; plusieurs expériences le même jour = une seule date.
6. L'ancienne note `rating` n'est jamais lue comme efficacité ni préférence.
Migration `20261207180000_esgrima_trois_notes.sql` (UAT puis PROD) : `efficacy`, `difficulty`, `preference` (1–5, nullables). RLS existante inchangée.
Effet sur le compte du PO (Admin + Élève liés) : 610 (61 h) + 780 (39 premières pratiques historiques) + 30 (3 consolidations historiques) = **1 420 points → Contender III** (prochaine barrette Contender IV à 1 600 : 180 points, soit 18 h ou 2 techniques acquises). Avec les anciens paliers du lot A, le même total donnait Prospect.

## ARB-04 — schéma, RLS et synchronisation soumis au DT (non appliqués)

- Migration proposée : `supabase/proposals/youtube_tables_PROPOSITION_DT.sql` (4 tables, RLS, tâche horaire en commentaire).
  - `esg_yt_channels` (partagée ; écriture fonction serveur seule ; lecture si suivie par le pratiquant ou un compte lié).
  - `esg_yt_videos` (clé = identifiant YouTube ; même règle de lecture).
  - `esg_yt_follows` (clé utilisateur + chaîne ; lecture et désabonnement par le pratiquant ; création par la fonction après confirmation).
  - `esg_yt_news` (clé utilisateur + vidéo, donc aucun doublon possible ; lecture et « consulté » par le pratiquant ; création par la fonction seule).
- Fonction serveur préparée, non déployée : `supabase/functions/youtube-sync/index.ts` (actions `resolve`, `follow`, `sync`), contrôle d'appartenance au club, clé lue dans les secrets.
- Synchronisation : une fois par heure (minute 7) via `pg_cron` + `pg_net`, une requête `playlistItems.list` (1 unité) par chaîne suivie, quel que soit le nombre d'abonnés ; nouveautés créées seulement pour les vidéos publiées après la date d'abonnement (pas de rafale au premier abonnement).
- Quota : 24 unités par chaîne et par jour, quota par défaut 10 000 unités/jour → environ 400 chaînes ; recherche par nom limitée à 100 appels/jour (quota dédié). Coût : 0 €.
- Conservation : métadonnées rafraîchies à chaque synchronisation ; vidéos non rafraîchies depuis 30 jours supprimées ; aucune vidéo téléchargée, lecture via le lecteur officiel.
- Logique pure testée sans clé (`src/lib/youtube/channel.ts`, 14 tests) : nom / @handle / URL / identifiant, playlist des publications, règle de nouveauté, déduplication.
- Décision attendue : validation du schéma, des politiques RLS et de la tâche horaire ; création de la clé par le PO (procédure ci-dessous).

### Procédure PO — clé YouTube (gratuite)
1. Ouvrir https://console.cloud.google.com avec ton compte Google ; créer un projet « ESGRIMA » (aucune carte bancaire n'est demandée pour cette API).
2. Menu « API et services » → « Bibliothèque » → rechercher « YouTube Data API v3 » → « Activer ».
3. « API et services » → « Identifiants » → « Créer des identifiants » → « Clé API ».
4. Sur la clé : « Restrictions d'API » → « Restreindre la clé » → cocher uniquement « YouTube Data API v3 » → Enregistrer.
5. Dans le tableau de bord Supabase du projet PROD : « Edge Functions » → « Secrets » → ajouter `YOUTUBE_API_KEY` = la clé. Ne la colle ni dans un chat, ni dans un ticket, ni dans GitHub.
6. Prévenir Claude Code que le secret est en place : déploiement de la fonction, de la tâche horaire et du parcours dans Inspiration après validation DT.

## ARB-02 — formules (rappel) et référentiel de positions proposé

Les formules et simulations figurent plus haut (section ARB-02). Ordre retenu par le DT : Expérience, Technicité (techniques **acquises**), Maîtrise, Polyvalence, Régularité. Ajustement proposé suite à cette décision : Technicité = 100 × √(min(1, A / 150)), A = techniques acquises (référence : 150 techniques, parcours mixte Champion).
Référentiel de positions proposé pour la Polyvalence (12, à valider PO) : Debout ; Garde fermée ; Demi-garde (dessous) ; Gardes ouvertes (De La Riva, araignée, papillon…) ; Demi-garde (dessus) ; Passage de garde ; Contrôle latéral ; Montée ; Dos ; Nord-Sud ; Tortue ; Jambes (ashi garami et entrées). Familles : les 10 familles de la bibliothèque.
Aucun score n'est implémenté avant validation.

## ARB-03 — suspendu : catalogue (rappel) et spécifications des futurs assets

Catalogue des vingt récompenses : voir la section ARB-03 ci-dessus. Spécifications attendues pour les ressources fournies par le DT :
- Format : SVG vectoriel optimisé (pas de bitmap intégré), fond transparent ; un fichier par calque et par orientation.
- Canevas commun : viewBox 0 0 512 512, cadrage buste, zone de sécurité de 32 px, point d'ancrage du cou commun à tous les calques d'une orientation.
- Orientations : `face`, `trois-quarts`, `profil` (profil tourné vers la droite).
- Calques et ordre d'empilement : fond (optionnel) → corps et tenue → cou et tête (morphotype) → oreilles (variante facultative) → expression (yeux, sourcils, bouche) → pilosité faciale → coiffure → accessoires.
- Couleurs paramétrables : teintes de peau et de cheveux via `fill="var(--skin)"`, `var(--skin-shade)`, `var(--hair)`, `var(--hair-shade)` ; contours `#0E0D0B`, épaisseur 6 px à 512 (lisible à 48 px) ; palette ESGRIMA : or `#C9A15B`, vert `#009C3B`, jaune `#FFDF00`, rouge `#B3261E`.
- Morphotypes : M1–M4, F1–F3, formes de visage distinctes (pas une simple variation de teinte).
- Expressions : `sourire` (Contender), `determine` (Prospect, Prelim), `serieux` (Main Card), `veteran` (Top Contender, Champion). Aucun protège-dents.
- Nommage : `{morphotype}_{orientation}_{calque}_{variante}.svg`, ex. `F2_face_coiffure_chignon.svg`.
- Poids : 30 Ko maximum par fichier, sans police ni script embarqué.
- Droits : œuvres originales cédées à ESGRIMA ; aucune ressource issue d'une génération payante récurrente.
