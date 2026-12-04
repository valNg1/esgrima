-- ESG-0002 — bibliothèque initiale du PO (généré par supabase/seed/initial_library.py). Idempotent : ne fait rien si déjà chargée.
do $$
declare v_owner uuid; ids jsonb := '{}'::jsonb; rid uuid; tid uuid;
begin
  select id into v_owner from auth.users where email = 'nguyen.valery1@gmail.com';
  if v_owner is null then raise exception 'owner not found'; end if;
  if exists (select 1 from public.esg_techniques where owner_id = v_owner and 'esg-0002' = any(tags)) then raise notice 'already seeded'; return; end if;
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Passage de garde fermée « classique »', 'Closed guard pass', null, 'Passages de garde', 'technique', 'Garde fermée (dessus)', null, null, null, null, null, null, '### Progression initiale
1. Passage de garde fermée « classique ».', null, null, 'Progression initiale', true, '« Classique » : variante de passage non précisée (ouverture debout ou à genoux ?) — à préciser par le PO.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('passage_garde_fermee', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Passage São Paulo', 'São Paulo Pass', 'Passagem São Paulo', 'Passages de garde', 'technique', null, 'Contrôle (Cross Face)', 'gi', '1. Prendre la manche ou le poignet, main à plat, sans alerter l''adversaire.
2. Mettre l''adversaire sur la tranche.
3. Retirer la jambe près du sol.
4. Passer la jambe en serrant bien les genoux.
5. Installer le Cross Face.', 'Main à plat et prise souple pour ne pas alerter. Genoux serrés au passage de la jambe.', 'Après le passage : immobiliser ; passer au-dessus ; se laisser renverser puis clé avec le bras dans le dos.', null, '### Progression initiale
2. Passage São Paulo.

---

### São Paulo Pass — approfondissement
1. Prendre la manche ou le poignet, main à plat. Être souple pour ne pas alerter l''adversaire.
2. Mettre l''adversaire sur la tranche.
3. Retirer la jambe près du sol.
4. Passer la jambe en serrant bien les genoux.
5. Installer le Cross Face.

Options :

- Immobiliser.
- Passer au-dessus.
- Se laisser renverser et, avec le bras dans le dos, faire une clé.', null, null, 'Progression initiale + approfondissement', true, 'Option « se laisser renverser… faire une clé » : clé non nommée (Kimura ?). Gi déduit de « la manche » (le poignet reste possible en No-Gi).', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('sao_paulo', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Passage en demi-garde', 'Half guard pass', null, 'Passages de garde', 'technique', 'Demi-garde (dessus)', null, null, null, null, null, null, '### Progression initiale
3. Passage en demi-garde.', null, null, 'Progression initiale', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('passage_demi_garde', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Passage de demi-garde : dégagement de la jambe', null, null, 'Passages de garde', 'variante', 'Demi-garde (dessus)', null, null, null, null, null, null, '### Progression initiale
4. Passage de demi-garde : dégagement de la jambe.', null, null, 'Progression initiale', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('degagement_jambe', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Knee Shield', 'Knee Shield (Z-guard)', 'Meia-guarda com joelho', 'Gardes', 'technique', 'Demi-garde (dessous)', null, null, null, null, null, null, '### Progression initiale
5. Knee Shield.', null, null, 'Progression initiale', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('knee_shield', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Knee Shield vers prise du dos', null, null, 'Prises du dos', 'enchainement', 'Knee Shield', 'Dos', null, null, null, null, null, '### Progression initiale
6. Knee Shield vers prise du dos.', null, null, 'Progression initiale', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('knee_shield_dos', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Knee Shield vers renversement', null, null, 'Renversements', 'enchainement', 'Knee Shield', null, null, null, null, null, null, '### Progression initiale
7. Knee Shield vers renversement.', null, null, 'Progression initiale', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('knee_shield_renversement', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Passage du Knee Shield avec blocage de la jambe du dessous', null, null, 'Passages de garde', 'variante', 'Demi-garde (dessus) face au Knee Shield', null, null, null, null, null, null, '**Passage de demi-garde :**

- Knee Shield avec blocage de la jambe du dessous.', null, null, 'Techniques complémentaires — dates non renseignées', true, 'Classé côté passeur (rubrique « Passage de demi-garde ») : à confirmer que le blocage est fait par le joueur du dessus.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('passage_knee_shield_blocage', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Renversement de face vers étranglement', null, null, 'Renversements', 'enchainement', null, null, null, null, null, null, null, '### Progression initiale
8. Grappling : renversement de face vers étranglement.', null, null, 'Progression initiale', true, '« Grappling » : signifie No-Gi ? Position de départ et étranglement non précisés.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('renversement_face_etranglement', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Esgrima / Underhook en demi-garde', 'Half guard underhook (Esgrima)', 'Esgrima', 'Gardes', 'technique', 'Demi-garde (dessous) — jambe prise, bras extérieur', null, null, null, null, null, null, '### 6 novembre
- Underhook.

---

### 27 novembre — Carolina
Esgrima / Underhook.

Position initiale : jambe prise, bras extérieur.', '2026-11-06'::date, 'Carolina', '6 novembre ; 27 novembre — Carolina', true, 'Fusion « Underhook » (6 nov.) et « Esgrima / Underhook » (27 nov.) — à confirmer. « Carolina » interprété comme enseignante (ou lieu ?).', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('esgrima', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Old School', 'Old School Sweep', 'Raspagem old school', 'Renversements', 'technique', 'Demi-garde (dessous)', null, null, null, null, null, null, '### 6 novembre
- Old School.

---

### 22 novembre
Dogfight / Old School :

- Renversement.', '2026-11-06'::date, null, '6 novembre ; 22 novembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('old_school', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Dogfight', 'Dogfight', null, 'Transitions', 'technique', 'Demi-garde (dessous), à genoux avec underhook', null, null, null, null, null, 'Jambe tendue → « lean arm » et prise du dos.', '### 6 novembre
- Dogfight.

---

### 22 novembre
Dogfight / Old School :

- Renversement.
- Si jambe tendue : « lean arm » et prise du dos.', '2026-11-06'::date, null, '6 novembre ; 22 novembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('dogfight', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, '« Lean arm » et prise du dos (si jambe tendue)', null, null, 'Prises du dos', 'variante', 'Dogfight', 'Dos', null, null, null, null, null, '### 22 novembre
Dogfight / Old School :

- Si jambe tendue : « lean arm » et prise du dos.', '2026-11-22'::date, null, '22 novembre', true, 'Terme « lean arm » non identifié (« limp arm » ?) — à valider.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('lean_arm_dos', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Clock Choke', 'Clock Choke', 'Estrangulamento relógio', 'Soumissions', 'technique', 'Tortue (dessus)', null, 'gi', null, null, null, null, '### 6 novembre
- Clock Choke (note originale : clockshock).', '2026-11-06'::date, null, '6 novembre', true, 'Terme corrigé depuis « clockshock ». Position de départ (tortue) et Gi déduits de la technique usuelle — à confirmer.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('clock_choke', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Étranglement de face depuis la demi-garde', null, null, 'Soumissions', 'technique', 'Demi-garde', null, null, null, null, null, null, '### 10 novembre
- Étranglement de face en partant de la demi-garde.', '2026-11-10'::date, null, '10 novembre', true, 'Type d''étranglement non précisé (et côté : dessus ou dessous ?).', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('etranglement_face_demi_garde', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Retour en garde fermée, coudes bas', null, null, 'Évasions et défenses', 'technique', null, 'Garde fermée', null, null, 'Coudes bas.', null, null, '### 10 novembre
- Retour en garde fermée, coudes bas.', '2026-11-10'::date, null, '10 novembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('retour_garde_fermee', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Drill garde fermée : clé de bras, triangle, omoplata', null, null, 'Drills', 'drill', 'Garde fermée (dessous)', null, null, '1. Clé de bras.
2. Triangle.
3. Omoplata.', null, null, null, '### 13 novembre — Quiberon
Drill depuis la garde fermée :

- Clé de bras.
- Triangle.
- Omoplata.', '2026-11-13'::date, null, '13 novembre — Quiberon', true, '« Quiberon » interprété comme lieu (stage ?) — à confirmer.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('drill_garde_fermee', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Clé de bras (Juji Gatame)', 'Armbar', 'Chave de braço', 'Soumissions', 'technique', 'Garde fermée ; 100 kg', null, null, null, null, 'Depuis la garde fermée (13 nov.) ; depuis le 100 kg (3 déc.).', null, '### 13 novembre — Quiberon
Drill depuis la garde fermée :

- Clé de bras.

---

### 3 décembre
**Finitions à partir de la position 100 kg :**

3. Juji Gatame.', '2026-11-13'::date, null, '13 novembre — Quiberon ; 3 décembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('juji_gatame', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Triangle', 'Triangle Choke', 'Triângulo', 'Soumissions', 'technique', 'Garde fermée ; 100 kg', null, null, null, null, 'Depuis la garde fermée ; depuis le 100 kg avec « gouvernail ».', null, '### 13 novembre — Quiberon
Drill depuis la garde fermée :

- Triangle.

---

### 3 décembre
**Finitions à partir de la position 100 kg :**

4. Triangle et gouvernail.', '2026-11-13'::date, null, '13 novembre — Quiberon ; 3 décembre', true, 'Terme « gouvernail » (3 déc.) non identifié — à valider.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('triangle', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Omoplata', 'Omoplata', 'Omoplata', 'Soumissions', 'technique', 'Garde fermée', null, null, null, null, 'Contre un adversaire qui se relève : omoplata ou roulade vers immobilisation (en avant ou sur le côté).', null, '### 13 novembre — Quiberon
Drill depuis la garde fermée :

- Omoplata.

---

**Adversaire qui se relève depuis la garde fermée :**

- Omoplata ou roulade vers immobilisation en avant ou sur le côté.', '2026-11-13'::date, null, '13 novembre — Quiberon ; techniques complémentaires', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('omoplata', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Garde fermée : adversaire qui se relève', null, null, 'Transitions', 'enchainement', 'Garde fermée (dessous), adversaire debout', null, null, '1. Bras croisé.
2. Prise de la jambe.
3. Omoplata ou roulade vers immobilisation (en avant ou sur le côté).', null, null, null, '**Adversaire qui se relève depuis la garde fermée :**

- Bras croisé.
- Prise de la jambe.
- Omoplata ou roulade vers immobilisation en avant ou sur le côté.', null, null, 'Techniques complémentaires — dates non renseignées', true, '« Bras croisé » : prise croisée sur la manche/le bras ? Séquence ou options alternatives ? — à préciser.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('adversaire_se_releve', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Demi-garde : jambe prise, renversement et clé de jambe', null, null, 'Renversements', 'enchainement', 'Demi-garde — adversaire dessus, jambe prise', null, null, '1. Adversaire dessus, jambe prise.
2. Renversement et fermeture de la jambe.
3. Clé de jambe (cheville ou mollet).', null, null, null, '**Demi-garde :**

- Dessus, jambe prise.
- Renversement et fermeture de la jambe.
- Clé de jambe, cheville ou mollet.', null, null, 'Techniques complémentaires — dates non renseignées', true, 'Lu comme un enchaînement en 3 temps ; « Dessus, jambe prise » : qui est dessus ? — à confirmer.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('demi_garde_jambe_prise', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Clé de jambe (cheville ou mollet)', 'Straight ankle lock / Calf slicer', null, 'Soumissions', 'technique', 'Demi-garde', null, null, null, null, null, null, '**Demi-garde :**

- Clé de jambe, cheville ou mollet.', null, null, 'Techniques complémentaires — dates non renseignées', true, 'Deux finitions possibles (cheville ou mollet) regroupées — à scinder si besoin.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('cle_jambe', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Demi-garde vers prise du dos et étranglement', null, null, 'Prises du dos', 'enchainement', 'Demi-garde', 'Dos', null, null, null, null, null, '**Prises du dos :**

- Demi-garde vers prise du dos et étranglement.', null, null, 'Techniques complémentaires — dates non renseignées', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('demi_garde_dos_etranglement', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Garde fermée vers prise du dos avec le lapel dans le dos', null, null, 'Prises du dos', 'technique', 'Garde fermée', 'Dos', 'gi', null, null, null, null, '**Prises du dos :**

- Garde fermée vers prise du dos avec le lapel dans le dos.', null, null, 'Techniques complémentaires — dates non renseignées', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('garde_fermee_dos_lapel', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Double Under', 'Double Under Pass', null, 'Passages de garde', 'technique', null, null, 'nogi', null, null, null, null, '**No-Gi :**

- Double Under.', null, null, 'Techniques complémentaires — No-Gi', true, 'Interprété comme passage « double under » ; pourrait aussi désigner un contrôle debout (body lock).', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('double_under', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Coup d''épaule', null, null, 'Combat debout', 'technique', null, null, 'nogi', null, null, null, null, '**No-Gi :**

- Coup d''épaule.', null, null, 'Techniques complémentaires — No-Gi', true, 'Terme à préciser (shoulder bump / pression d''épaule ?) et famille à confirmer.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('coup_epaule', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Prise du dos (No-Gi)', null, null, 'Prises du dos', 'technique', null, 'Dos', 'nogi', null, null, null, null, '**No-Gi :**

- Prise du dos.', null, null, 'Techniques complémentaires — No-Gi', true, 'Entrée générique : position de départ non précisée.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('prise_dos_nogi', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Projection et prise du dos', null, null, 'Combat debout', 'enchainement', 'Debout', 'Dos', 'nogi', null, null, null, null, '**No-Gi :**

- Projection et prise du dos.', null, null, 'Techniques complémentaires — No-Gi', true, 'Projection non nommée.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('projection_dos', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Esgrima — enchaînement 1 : de la langouste au dos ou au renversement', null, null, 'Transitions', 'enchainement', 'Demi-garde — jambe prise, bras extérieur', 'Dos ou renversement', null, '1. Langouste.
2. Bras gauche qui rentre.
3. Poser le cadre.
4. Knee Shield.
5. Esgrima.
6. Prise du dos ou renversement.', null, null, null, '### 27 novembre — Carolina
Esgrima / Underhook.

Position initiale : jambe prise, bras extérieur.

**Enchaînement 1 :**

1. Langouste.
2. Bras gauche qui rentre.
3. Poser le cadre.
4. Knee Shield.
5. Esgrima.
6. Prise du dos ou renversement.', '2026-11-27'::date, 'Carolina', '27 novembre — Carolina', true, '« Langouste » (crevette / hip escape ?) et « poser le cadre » (frame) à confirmer ; « Carolina » = enseignante ?', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('esgrima_enchainement_1', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Esgrima — enchaînement 2 : renversement côté bras', null, null, 'Renversements', 'enchainement', null, null, null, '1. Renversement côté bras en ramenant le coude.
2. Deux pieds au sol.', null, null, 'Impossible de passer le bras en dessous.', '### 27 novembre — Carolina
Esgrima / Underhook.

Position initiale : jambe prise, bras extérieur.

**Enchaînement 2 :**

Si impossibilité de mettre le bras en dessous :

- Renversement côté bras en ramenant le coude.
- Deux pieds au sol.', '2026-11-27'::date, 'Carolina', '27 novembre — Carolina', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('esgrima_enchainement_2', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Esgrima — enchaînement 3 : reprise de l''Esgrima', null, null, 'Transitions', 'enchainement', null, null, null, null, null, null, 'L''adversaire pose sa main pour bloquer le renversement.', '### 27 novembre — Carolina
Esgrima / Underhook.

Position initiale : jambe prise, bras extérieur.

**Enchaînement 3 :**

Si l''adversaire pose sa main pour bloquer le renversement :

- Reprendre l''Esgrima.', '2026-11-27'::date, 'Carolina', '27 novembre — Carolina', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('esgrima_enchainement_3', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Contrôle au sol', null, null, 'Contrôles et immobilisations', 'technique', null, null, null, null, null, null, null, '### 30 novembre
- Contrôle au sol.', '2026-11-30'::date, null, '30 novembre', true, 'Entrée générique : quel contrôle (100 kg, montée, genou au ventre) ?', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('controle_sol', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Tour du monde', null, null, 'Transitions', 'technique', null, null, null, null, null, null, null, '### 30 novembre
- Tour du monde.', '2026-11-30'::date, null, '30 novembre', true, 'Interprété comme rotation autour de l''adversaire entre contrôles (« around the world ») — à confirmer.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('tour_du_monde', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Finitions depuis le 100 kg', null, null, 'Drills', 'drill', '100 kg (contrôle latéral)', null, null, '1. Americana.
2. Kimura.
3. Juji Gatame.
4. Triangle et gouvernail.', null, null, null, '### 3 décembre
**Finitions à partir de la position 100 kg :**

1. Americana.
2. Kimura.
3. Juji Gatame.
4. Triangle et gouvernail.', '2026-12-03'::date, null, '3 décembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('finitions_100kg', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Americana', 'Americana', 'Americana', 'Soumissions', 'technique', '100 kg', null, null, null, null, null, null, '### 3 décembre
**Finitions à partir de la position 100 kg :**

1. Americana.', '2026-12-03'::date, null, '3 décembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('americana', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'Kimura', 'Kimura', 'Kimura', 'Soumissions', 'technique', '100 kg', null, null, null, null, null, null, '### 3 décembre
**Finitions à partir de la position 100 kg :**

2. Kimura.', '2026-12-03'::date, null, '3 décembre', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('kimura', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, '« Main revert » et jambe en travers', null, null, 'Transitions', 'technique', null, null, null, null, null, null, null, '### 3 décembre
**Technique complémentaire :**

- « Main revert » et jambe en travers.', '2026-12-03'::date, null, '3 décembre', true, 'Terme « main revert » non identifié (main au sol / « reverse » ?) ; famille provisoire.', 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('main_revert', tid);
  insert into public.esg_techniques (owner_id, name, name_en, name_pt, category, technique_type, position_start, position_end, gi, steps, key_points, variants, opponent_reactions, original_note, learned_on, teacher, source_context, uncertain, uncertainty_note, validation_status, mastery, tags) values (v_owner, 'No-Gi demi-garde : verrouillage, bascule, prise du dos', null, null, 'Prises du dos', 'enchainement', 'Demi-garde (dessous)', 'Dos', 'nogi', '1. Verrouillage de la jambe.
2. Basculer vers le haut.
3. Prise du dos.', null, null, null, '### No-Gi — demi-garde
- Verrouillage de la jambe.
- Basculer vers le haut.
- Prise du dos.', null, null, 'No-Gi — demi-garde', false, null, 'a_valider', null, array['esg-0002','notes-po']) returning id into tid;
  ids := ids || jsonb_build_object('nogi_demi_garde', tid);
  update public.esg_techniques set parent_id = (ids->>'passage_demi_garde')::uuid where id = (ids->>'degagement_jambe')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'knee_shield')::uuid] where id = (ids->>'knee_shield_dos')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'knee_shield')::uuid] where id = (ids->>'knee_shield_renversement')::uuid;
  update public.esg_techniques set parent_id = (ids->>'passage_demi_garde')::uuid where id = (ids->>'passage_knee_shield_blocage')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'knee_shield')::uuid] where id = (ids->>'passage_knee_shield_blocage')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'dogfight')::uuid, (ids->>'esgrima')::uuid] where id = (ids->>'old_school')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'esgrima')::uuid] where id = (ids->>'dogfight')::uuid;
  update public.esg_techniques set parent_id = (ids->>'dogfight')::uuid where id = (ids->>'lean_arm_dos')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'juji_gatame')::uuid, (ids->>'triangle')::uuid, (ids->>'omoplata')::uuid] where id = (ids->>'drill_garde_fermee')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'omoplata')::uuid] where id = (ids->>'adversaire_se_releve')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'cle_jambe')::uuid] where id = (ids->>'demi_garde_jambe_prise')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'prise_dos_nogi')::uuid] where id = (ids->>'projection_dos')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'esgrima')::uuid, (ids->>'knee_shield')::uuid] where id = (ids->>'esgrima_enchainement_1')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'esgrima')::uuid] where id = (ids->>'esgrima_enchainement_2')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'esgrima')::uuid] where id = (ids->>'esgrima_enchainement_3')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'controle_sol')::uuid] where id = (ids->>'tour_du_monde')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'americana')::uuid, (ids->>'kimura')::uuid, (ids->>'juji_gatame')::uuid, (ids->>'triangle')::uuid] where id = (ids->>'finitions_100kg')::uuid;
  update public.esg_techniques set related_ids = array[(ids->>'prise_dos_nogi')::uuid] where id = (ids->>'nogi_demi_garde')::uuid;
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'knee_shield')::uuid, (ids->>'knee_shield_dos')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'knee_shield')::uuid, (ids->>'knee_shield_renversement')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'knee_shield')::uuid, (ids->>'esgrima')::uuid, 'enchainement', null, 'Enchaînement 1 (27 nov.) : Knee Shield puis Esgrima');
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'dogfight')::uuid, (ids->>'old_school')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'dogfight')::uuid, (ids->>'lean_arm_dos')::uuid, 'reaction', 'jambe tendue', null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'esgrima')::uuid, (ids->>'esgrima_enchainement_2')::uuid, 'reaction', 'impossible de mettre le bras en dessous', null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'esgrima_enchainement_2')::uuid, (ids->>'esgrima_enchainement_3')::uuid, 'reaction', 'il pose sa main pour bloquer le renversement', null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'esgrima_enchainement_3')::uuid, (ids->>'esgrima')::uuid, 'enchainement', null, 'reprendre l''Esgrima');
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'adversaire_se_releve')::uuid, (ids->>'omoplata')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'demi_garde_jambe_prise')::uuid, (ids->>'cle_jambe')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'projection_dos')::uuid, (ids->>'prise_dos_nogi')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'finitions_100kg')::uuid, (ids->>'americana')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'finitions_100kg')::uuid, (ids->>'kimura')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'finitions_100kg')::uuid, (ids->>'juji_gatame')::uuid, 'enchainement', null, null);
  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>'finitions_100kg')::uuid, (ids->>'triangle')::uuid, 'enchainement', null, null);
  select id into rid from public.esg_reference_techniques where name = 'Juji Gatame';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Juji Gatame', array['Armbar', 'Clé de bras', 'Chave de braço']::text[], 'Soumissions', 'Clé de coude en hyperextension, bras de l''adversaire entre les jambes.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'juji_gatame')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Triangle';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Triangle', array['Triangle Choke', 'Sankaku Jime', 'Triângulo']::text[], 'Soumissions', 'Étranglement avec les jambes en triangle autour du cou et d''un bras.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'triangle')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Omoplata';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Omoplata', array['Ashi Sankaku Garami']::text[], 'Soumissions', 'Clé d''épaule réalisée avec les jambes.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'omoplata')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Kimura';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Kimura', array['Ude Garami (inversé)', 'Double wristlock']::text[], 'Soumissions', 'Clé d''épaule en rotation interne, prise en figure-quatre.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'kimura')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Americana';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Americana', array['Ude Garami', 'Keylock']::text[], 'Soumissions', 'Clé d''épaule en rotation externe, prise en figure-quatre.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'americana')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Clock Choke';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Clock Choke', array['Relógio']::text[], 'Soumissions', 'Étranglement au col sur un adversaire en tortue, en tournant autour de lui.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'clock_choke')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'São Paulo Pass';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('São Paulo Pass', array['Passagem São Paulo']::text[], 'Passages de garde', 'Passage de garde en contrôlant le bras et en mettant l''adversaire sur la tranche.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'sao_paulo')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Knee Shield';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Knee Shield', array['Z-Guard', 'Demi-garde avec bouclier du genou']::text[], 'Gardes', 'Demi-garde du dessous avec le genou en bouclier entre les deux corps.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'knee_shield')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Old School Sweep';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Old School Sweep', array['Old School']::text[], 'Renversements', 'Renversement depuis la demi-garde du dessous avec underhook et contrôle de la jambe.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'old_school')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Dogfight';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Dogfight', array['Dog fight']::text[], 'Transitions', 'Position à genoux face à face depuis la demi-garde avec underhook.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'dogfight')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Esgrima';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Esgrima', array['Half Guard Underhook', 'Underhook']::text[], 'Gardes', 'Demi-garde du dessous avec passage du bras sous l''aisselle adverse (underhook).', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'esgrima')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Double Under Pass';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Double Under Pass', array['Double unders']::text[], 'Passages de garde', 'Passage avec les deux bras sous les jambes adverses en compressant le bassin.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'double_under')::uuid, rid, 'identique') on conflict do nothing;
  select id into rid from public.esg_reference_techniques where name = 'Side Control';
  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ('Side Control', array['100 kg', 'Cem quilos', 'Contrôle latéral']::text[], 'Contrôles et immobilisations', 'Immobilisation sur le côté, torse contre torse.', 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'controle_sol')::uuid, rid, 'liee') on conflict do nothing;
  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>'finitions_100kg')::uuid, rid, 'liee') on conflict do nothing;
end $$;
