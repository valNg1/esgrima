# ESGRIMA — Sprint Fighter Identity (base `bbde3e1`)

Configuration unique : `src/lib/fighterConfig.ts`. Moteur : `src/lib/fighterXp.ts`. Recommandations : `src/lib/fighterActions.ts`.

## Barème XP (ordre de mission)
| Source | XP | Donnée utilisée |
|---|---|---|
| 1 heure d'entraînement personnel | +10 | `esg_sessions.duration_min` du membre, séances passées. 90 min = 15 XP. |
| Capsule complétée et pratiquée | +20 | 1re expérience notée par le membre sur une capsule de sa bibliothèque. Une seule fois par capsule. |
| Technique consolidée lors d'une nouvelle séance | +10 | Chaque date de pratique supplémentaire sur une capsule déjà pratiquée. |

Garanties :
- **Calcul déterministe**, rien n'est stocké : une séance modifiée ou supprimée recalcule le total automatiquement. Historique entièrement pris en compte. Aucune migration.
- **Heures collectives du club** (`esg_weekly_volume`) : jamais utilisées.
- **Séance sans durée** : 0 XP (pas de valeur inventée), et le membre est invité à la compléter.
- **Doubles comptages impossibles** : plusieurs évaluations le même jour sur la même capsule = une seule date ; la capsule n'est comptée qu'une fois ; les dates futures sont ignorées.
- **Consultation d'une capsule** : 0 XP (seule une expérience notée compte).
- **Statut** indépendant des grades officiels de JJB, sans classement entre membres.

## Statuts du Fighting Club
| Statut | XP total (PO) | XP entraînement min. (proposé) | XP techniques min. (proposé) | Équivalent indicatif | Médaillon |
|---|---|---|---|---|---|
| Rookie | 0 | — | — | — | rookie |
| Practitioner | 100 | — | — | — | practitioner |
| Fighter | 300 | 100 | 60 | 10 h + 3 capsules | fighter |
| Warrior | 750 | 250 | 200 | 25 h + ~10 capsules/consolidations | warrior |
| Elite Fighter | 1 500 | 500 | 450 | 50 h + bagage large | gladiator (casque) |
| Mastermind | 3 000 | 1 000 | 900 | 100 h + bagage complet | mastermind |

XP techniques = capsules + consolidations. Un statut est atteint quand les trois seuils le sont. Les XP restants affichés correspondent au plus grand écart (total ou dimension manquante), et l'accueil précise la dimension qui bloque.

## Accueil (ordre strict)
1. **Fighter Identity** : nom, médaillon, statut, total XP, prochain statut, barre de progression, XP restants.
2. **Mes accomplissements** : temps sur le tatami (+XP) → /intensite ; capsules complétées (+XP, consolidations) → /bagage.
3. **À toi de jouer** : 3 actions maximum, une par type tant que possible, avec bénéfice et XP du barème réel.
   - Types : consolider une technique, participer au prochain entraînement, compléter une capsule, renseigner une séance incomplète.
   - Profil orienté tatami : priorité aux capsules. Profil orienté capsules : priorité au tatami.
   - Note < 4★ : consolidation.
   - Dimension manquante pour le prochain statut : l'action qui la comble.
4. **Vie du Fighting Club** : Planning Infinity Combat, Culture JJB, Presentes (accès secondaires).

## À valider par le PO
1. Seuils complémentaires par dimension (tableau ci-dessus).
2. Consolidation = nouvelle **date** de pratique (pas de plafond hebdomadaire).
3. Consolidation proposée si note < 4★ ou pratique datant de 14 jours ou plus.
4. Les XP sont auto-déclaratifs (durées et expériences saisies par le membre) : aucun contrôle du club n'est possible sans nouvelle donnée.

## Retour arrière
Branche `rollback/prod-pre-fighter-identity` (= `bbde3e1`).
