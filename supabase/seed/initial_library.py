"""ESG-0002 — Bibliothèque initiale du PO (notes du 04/12/2026).

Source conservée : docs/source/ESG-0002-notes-po-bibliotheque-initiale.md
Règles : notes originales verbatim (original_note), fusion des doublons (notes concaténées avec « --- »),
familles = taxonomie DT, gi seulement si l'information est présente, dates 2026 (année non écrite dans les notes,
déduite : 3 mois de pratique jusqu'au 3 décembre), maîtrise jamais attribuée, termes incertains signalés.
Usage : python3 initial_library.py > initial_library.sql
"""
import json

OWNER_EMAIL = "nguyen.valery1@gmail.com"
SEP = "\n\n---\n\n"

T = []  # techniques
def t(key, name, family, kind, notes, **kw):
    T.append(dict(key=key, name=name, category=family, technique_type=kind,
                  original_note=SEP.join(notes), **kw))

PI = "### Progression initiale"
t("passage_garde_fermee", "Passage de garde fermée « classique »", "Passages de garde", "technique",
  [f"{PI}\n1. Passage de garde fermée « classique »."],
  name_en="Closed guard pass", position_start="Garde fermée (dessus)", source_context="Progression initiale",
  uncertain=True, uncertainty_note="« Classique » : variante de passage non précisée (ouverture debout ou à genoux ?) — à préciser par le PO.")
t("sao_paulo", "Passage São Paulo", "Passages de garde", "technique",
  [f"{PI}\n2. Passage São Paulo.",
   "### São Paulo Pass — approfondissement\n1. Prendre la manche ou le poignet, main à plat. Être souple pour ne pas alerter l'adversaire.\n2. Mettre l'adversaire sur la tranche.\n3. Retirer la jambe près du sol.\n4. Passer la jambe en serrant bien les genoux.\n5. Installer le Cross Face.\n\nOptions :\n\n- Immobiliser.\n- Passer au-dessus.\n- Se laisser renverser et, avec le bras dans le dos, faire une clé."],
  name_en="São Paulo Pass", name_pt="Passagem São Paulo", gi="gi",
  steps="1. Prendre la manche ou le poignet, main à plat, sans alerter l'adversaire.\n2. Mettre l'adversaire sur la tranche.\n3. Retirer la jambe près du sol.\n4. Passer la jambe en serrant bien les genoux.\n5. Installer le Cross Face.",
  key_points="Main à plat et prise souple pour ne pas alerter. Genoux serrés au passage de la jambe.",
  variants="Après le passage : immobiliser ; passer au-dessus ; se laisser renverser puis clé avec le bras dans le dos.",
  position_end="Contrôle (Cross Face)", source_context="Progression initiale + approfondissement",
  uncertain=True, uncertainty_note="Option « se laisser renverser… faire une clé » : clé non nommée (Kimura ?). Gi déduit de « la manche » (le poignet reste possible en No-Gi).")
t("passage_demi_garde", "Passage en demi-garde", "Passages de garde", "technique",
  [f"{PI}\n3. Passage en demi-garde."],
  name_en="Half guard pass", position_start="Demi-garde (dessus)", source_context="Progression initiale")
t("degagement_jambe", "Passage de demi-garde : dégagement de la jambe", "Passages de garde", "variante",
  [f"{PI}\n4. Passage de demi-garde : dégagement de la jambe."],
  parent="passage_demi_garde", position_start="Demi-garde (dessus)", source_context="Progression initiale")
t("knee_shield", "Knee Shield", "Gardes", "technique",
  [f"{PI}\n5. Knee Shield."],
  name_en="Knee Shield (Z-guard)", name_pt="Meia-guarda com joelho", position_start="Demi-garde (dessous)", source_context="Progression initiale")
t("knee_shield_dos", "Knee Shield vers prise du dos", "Prises du dos", "enchainement",
  [f"{PI}\n6. Knee Shield vers prise du dos."], related=["knee_shield"],
  position_start="Knee Shield", position_end="Dos", source_context="Progression initiale")
t("knee_shield_renversement", "Knee Shield vers renversement", "Renversements", "enchainement",
  [f"{PI}\n7. Knee Shield vers renversement."], related=["knee_shield"],
  position_start="Knee Shield", source_context="Progression initiale")
t("passage_knee_shield_blocage", "Passage du Knee Shield avec blocage de la jambe du dessous", "Passages de garde", "variante",
  ["**Passage de demi-garde :**\n\n- Knee Shield avec blocage de la jambe du dessous."],
  parent="passage_demi_garde", related=["knee_shield"], position_start="Demi-garde (dessus) face au Knee Shield",
  source_context="Techniques complémentaires — dates non renseignées",
  uncertain=True, uncertainty_note="Classé côté passeur (rubrique « Passage de demi-garde ») : à confirmer que le blocage est fait par le joueur du dessus.")
t("renversement_face_etranglement", "Renversement de face vers étranglement", "Renversements", "enchainement",
  [f"{PI}\n8. Grappling : renversement de face vers étranglement."],
  source_context="Progression initiale",
  uncertain=True, uncertainty_note="« Grappling » : signifie No-Gi ? Position de départ et étranglement non précisés.")
t("esgrima", "Esgrima / Underhook en demi-garde", "Gardes", "technique",
  ["### 6 novembre\n- Underhook.", "### 27 novembre — Carolina\nEsgrima / Underhook.\n\nPosition initiale : jambe prise, bras extérieur."],
  name_en="Half guard underhook (Esgrima)", name_pt="Esgrima", learned_on="2026-11-06", position_start="Demi-garde (dessous) — jambe prise, bras extérieur",
  source_context="6 novembre ; 27 novembre — Carolina", teacher="Carolina",
  uncertain=True, uncertainty_note="Fusion « Underhook » (6 nov.) et « Esgrima / Underhook » (27 nov.) — à confirmer. « Carolina » interprété comme enseignante (ou lieu ?).")
t("old_school", "Old School", "Renversements", "technique",
  ["### 6 novembre\n- Old School.", "### 22 novembre\nDogfight / Old School :\n\n- Renversement."],
  name_en="Old School Sweep", name_pt="Raspagem old school", learned_on="2026-11-06", position_start="Demi-garde (dessous)",
  source_context="6 novembre ; 22 novembre", related=["dogfight", "esgrima"])
t("dogfight", "Dogfight", "Transitions", "technique",
  ["### 6 novembre\n- Dogfight.", "### 22 novembre\nDogfight / Old School :\n\n- Renversement.\n- Si jambe tendue : « lean arm » et prise du dos."],
  name_en="Dogfight", learned_on="2026-11-06", position_start="Demi-garde (dessous), à genoux avec underhook",
  opponent_reactions="Jambe tendue → « lean arm » et prise du dos.", source_context="6 novembre ; 22 novembre", related=["esgrima"])
t("lean_arm_dos", "« Lean arm » et prise du dos (si jambe tendue)", "Prises du dos", "variante",
  ["### 22 novembre\nDogfight / Old School :\n\n- Si jambe tendue : « lean arm » et prise du dos."],
  parent="dogfight", learned_on="2026-11-22", position_start="Dogfight", position_end="Dos", source_context="22 novembre",
  uncertain=True, uncertainty_note="Terme « lean arm » non identifié (« limp arm » ?) — à valider.")
t("clock_choke", "Clock Choke", "Soumissions", "technique",
  ["### 6 novembre\n- Clock Choke (note originale : clockshock)."],
  name_en="Clock Choke", name_pt="Estrangulamento relógio", gi="gi", learned_on="2026-11-06", position_start="Tortue (dessus)",
  source_context="6 novembre",
  uncertain=True, uncertainty_note="Terme corrigé depuis « clockshock ». Position de départ (tortue) et Gi déduits de la technique usuelle — à confirmer.")
t("etranglement_face_demi_garde", "Étranglement de face depuis la demi-garde", "Soumissions", "technique",
  ["### 10 novembre\n- Étranglement de face en partant de la demi-garde."],
  learned_on="2026-11-10", position_start="Demi-garde", source_context="10 novembre",
  uncertain=True, uncertainty_note="Type d'étranglement non précisé (et côté : dessus ou dessous ?).")
t("retour_garde_fermee", "Retour en garde fermée, coudes bas", "Évasions et défenses", "technique",
  ["### 10 novembre\n- Retour en garde fermée, coudes bas."],
  learned_on="2026-11-10", position_end="Garde fermée", key_points="Coudes bas.", source_context="10 novembre")
t("drill_garde_fermee", "Drill garde fermée : clé de bras, triangle, omoplata", "Drills", "drill",
  ["### 13 novembre — Quiberon\nDrill depuis la garde fermée :\n\n- Clé de bras.\n- Triangle.\n- Omoplata."],
  learned_on="2026-11-13", position_start="Garde fermée (dessous)", source_context="13 novembre — Quiberon",
  steps="1. Clé de bras.\n2. Triangle.\n3. Omoplata.", related=["juji_gatame", "triangle", "omoplata"],
  uncertain=True, uncertainty_note="« Quiberon » interprété comme lieu (stage ?) — à confirmer.")
t("juji_gatame", "Clé de bras (Juji Gatame)", "Soumissions", "technique",
  ["### 13 novembre — Quiberon\nDrill depuis la garde fermée :\n\n- Clé de bras.", "### 3 décembre\n**Finitions à partir de la position 100 kg :**\n\n3. Juji Gatame."],
  name_en="Armbar", name_pt="Chave de braço", learned_on="2026-11-13", position_start="Garde fermée ; 100 kg",
  variants="Depuis la garde fermée (13 nov.) ; depuis le 100 kg (3 déc.).", source_context="13 novembre — Quiberon ; 3 décembre")
t("triangle", "Triangle", "Soumissions", "technique",
  ["### 13 novembre — Quiberon\nDrill depuis la garde fermée :\n\n- Triangle.", "### 3 décembre\n**Finitions à partir de la position 100 kg :**\n\n4. Triangle et gouvernail."],
  name_en="Triangle Choke", name_pt="Triângulo", learned_on="2026-11-13", position_start="Garde fermée ; 100 kg",
  variants="Depuis la garde fermée ; depuis le 100 kg avec « gouvernail ».", source_context="13 novembre — Quiberon ; 3 décembre",
  uncertain=True, uncertainty_note="Terme « gouvernail » (3 déc.) non identifié — à valider.")
t("omoplata", "Omoplata", "Soumissions", "technique",
  ["### 13 novembre — Quiberon\nDrill depuis la garde fermée :\n\n- Omoplata.", "**Adversaire qui se relève depuis la garde fermée :**\n\n- Omoplata ou roulade vers immobilisation en avant ou sur le côté."],
  name_en="Omoplata", name_pt="Omoplata", learned_on="2026-11-13", position_start="Garde fermée",
  variants="Contre un adversaire qui se relève : omoplata ou roulade vers immobilisation (en avant ou sur le côté).",
  source_context="13 novembre — Quiberon ; techniques complémentaires")
t("adversaire_se_releve", "Garde fermée : adversaire qui se relève", "Transitions", "enchainement",
  ["**Adversaire qui se relève depuis la garde fermée :**\n\n- Bras croisé.\n- Prise de la jambe.\n- Omoplata ou roulade vers immobilisation en avant ou sur le côté."],
  position_start="Garde fermée (dessous), adversaire debout", steps="1. Bras croisé.\n2. Prise de la jambe.\n3. Omoplata ou roulade vers immobilisation (en avant ou sur le côté).",
  related=["omoplata"], source_context="Techniques complémentaires — dates non renseignées",
  uncertain=True, uncertainty_note="« Bras croisé » : prise croisée sur la manche/le bras ? Séquence ou options alternatives ? — à préciser.")
t("demi_garde_jambe_prise", "Demi-garde : jambe prise, renversement et clé de jambe", "Renversements", "enchainement",
  ["**Demi-garde :**\n\n- Dessus, jambe prise.\n- Renversement et fermeture de la jambe.\n- Clé de jambe, cheville ou mollet."],
  position_start="Demi-garde — adversaire dessus, jambe prise", steps="1. Adversaire dessus, jambe prise.\n2. Renversement et fermeture de la jambe.\n3. Clé de jambe (cheville ou mollet).",
  related=["cle_jambe"], source_context="Techniques complémentaires — dates non renseignées",
  uncertain=True, uncertainty_note="Lu comme un enchaînement en 3 temps ; « Dessus, jambe prise » : qui est dessus ? — à confirmer.")
t("cle_jambe", "Clé de jambe (cheville ou mollet)", "Soumissions", "technique",
  ["**Demi-garde :**\n\n- Clé de jambe, cheville ou mollet."],
  name_en="Straight ankle lock / Calf slicer", position_start="Demi-garde", source_context="Techniques complémentaires — dates non renseignées",
  uncertain=True, uncertainty_note="Deux finitions possibles (cheville ou mollet) regroupées — à scinder si besoin.")
t("demi_garde_dos_etranglement", "Demi-garde vers prise du dos et étranglement", "Prises du dos", "enchainement",
  ["**Prises du dos :**\n\n- Demi-garde vers prise du dos et étranglement."],
  position_start="Demi-garde", position_end="Dos", source_context="Techniques complémentaires — dates non renseignées")
t("garde_fermee_dos_lapel", "Garde fermée vers prise du dos avec le lapel dans le dos", "Prises du dos", "technique",
  ["**Prises du dos :**\n\n- Garde fermée vers prise du dos avec le lapel dans le dos."],
  gi="gi", position_start="Garde fermée", position_end="Dos", source_context="Techniques complémentaires — dates non renseignées")
t("double_under", "Double Under", "Passages de garde", "technique",
  ["**No-Gi :**\n\n- Double Under."],
  name_en="Double Under Pass", gi="nogi", source_context="Techniques complémentaires — No-Gi",
  uncertain=True, uncertainty_note="Interprété comme passage « double under » ; pourrait aussi désigner un contrôle debout (body lock).")
t("coup_epaule", "Coup d'épaule", "Combat debout", "technique",
  ["**No-Gi :**\n\n- Coup d'épaule."],
  gi="nogi", source_context="Techniques complémentaires — No-Gi",
  uncertain=True, uncertainty_note="Terme à préciser (shoulder bump / pression d'épaule ?) et famille à confirmer.")
t("prise_dos_nogi", "Prise du dos (No-Gi)", "Prises du dos", "technique",
  ["**No-Gi :**\n\n- Prise du dos."],
  gi="nogi", position_end="Dos", source_context="Techniques complémentaires — No-Gi",
  uncertain=True, uncertainty_note="Entrée générique : position de départ non précisée.")
t("projection_dos", "Projection et prise du dos", "Combat debout", "enchainement",
  ["**No-Gi :**\n\n- Projection et prise du dos."],
  gi="nogi", position_start="Debout", position_end="Dos", related=["prise_dos_nogi"], source_context="Techniques complémentaires — No-Gi",
  uncertain=True, uncertainty_note="Projection non nommée.")
CAR = "### 27 novembre — Carolina\nEsgrima / Underhook.\n\nPosition initiale : jambe prise, bras extérieur.\n\n"
t("esgrima_enchainement_1", "Esgrima — enchaînement 1 : de la langouste au dos ou au renversement", "Transitions", "enchainement",
  [CAR + "**Enchaînement 1 :**\n\n1. Langouste.\n2. Bras gauche qui rentre.\n3. Poser le cadre.\n4. Knee Shield.\n5. Esgrima.\n6. Prise du dos ou renversement."],
  learned_on="2026-11-27", teacher="Carolina", position_start="Demi-garde — jambe prise, bras extérieur", position_end="Dos ou renversement",
  steps="1. Langouste.\n2. Bras gauche qui rentre.\n3. Poser le cadre.\n4. Knee Shield.\n5. Esgrima.\n6. Prise du dos ou renversement.",
  related=["esgrima", "knee_shield"], source_context="27 novembre — Carolina",
  uncertain=True, uncertainty_note="« Langouste » (crevette / hip escape ?) et « poser le cadre » (frame) à confirmer ; « Carolina » = enseignante ?")
t("esgrima_enchainement_2", "Esgrima — enchaînement 2 : renversement côté bras", "Renversements", "enchainement",
  [CAR + "**Enchaînement 2 :**\n\nSi impossibilité de mettre le bras en dessous :\n\n- Renversement côté bras en ramenant le coude.\n- Deux pieds au sol."],
  learned_on="2026-11-27", teacher="Carolina", opponent_reactions="Impossible de passer le bras en dessous.",
  steps="1. Renversement côté bras en ramenant le coude.\n2. Deux pieds au sol.", related=["esgrima"], source_context="27 novembre — Carolina")
t("esgrima_enchainement_3", "Esgrima — enchaînement 3 : reprise de l'Esgrima", "Transitions", "enchainement",
  [CAR + "**Enchaînement 3 :**\n\nSi l'adversaire pose sa main pour bloquer le renversement :\n\n- Reprendre l'Esgrima."],
  learned_on="2026-11-27", teacher="Carolina", opponent_reactions="L'adversaire pose sa main pour bloquer le renversement.",
  related=["esgrima"], source_context="27 novembre — Carolina")
t("controle_sol", "Contrôle au sol", "Contrôles et immobilisations", "technique",
  ["### 30 novembre\n- Contrôle au sol."], learned_on="2026-11-30", source_context="30 novembre",
  uncertain=True, uncertainty_note="Entrée générique : quel contrôle (100 kg, montée, genou au ventre) ?")
t("tour_du_monde", "Tour du monde", "Transitions", "technique",
  ["### 30 novembre\n- Tour du monde."], learned_on="2026-11-30", source_context="30 novembre", related=["controle_sol"],
  uncertain=True, uncertainty_note="Interprété comme rotation autour de l'adversaire entre contrôles (« around the world ») — à confirmer.")
F100 = "### 3 décembre\n**Finitions à partir de la position 100 kg :**\n\n"
t("finitions_100kg", "Finitions depuis le 100 kg", "Drills", "drill",
  [F100 + "1. Americana.\n2. Kimura.\n3. Juji Gatame.\n4. Triangle et gouvernail."],
  learned_on="2026-12-03", position_start="100 kg (contrôle latéral)", steps="1. Americana.\n2. Kimura.\n3. Juji Gatame.\n4. Triangle et gouvernail.",
  related=["americana", "kimura", "juji_gatame", "triangle"], source_context="3 décembre")
t("americana", "Americana", "Soumissions", "technique",
  [F100 + "1. Americana."], name_en="Americana", name_pt="Americana", learned_on="2026-12-03", position_start="100 kg", source_context="3 décembre")
t("kimura", "Kimura", "Soumissions", "technique",
  [F100 + "2. Kimura."], name_en="Kimura", name_pt="Kimura", learned_on="2026-12-03", position_start="100 kg", source_context="3 décembre")
t("main_revert", "« Main revert » et jambe en travers", "Transitions", "technique",
  ["### 3 décembre\n**Technique complémentaire :**\n\n- « Main revert » et jambe en travers."],
  learned_on="2026-12-03", source_context="3 décembre",
  uncertain=True, uncertainty_note="Terme « main revert » non identifié (main au sol / « reverse » ?) ; famille provisoire.")
t("nogi_demi_garde", "No-Gi demi-garde : verrouillage, bascule, prise du dos", "Prises du dos", "enchainement",
  ["### No-Gi — demi-garde\n- Verrouillage de la jambe.\n- Basculer vers le haut.\n- Prise du dos."],
  gi="nogi", position_start="Demi-garde (dessous)", position_end="Dos",
  steps="1. Verrouillage de la jambe.\n2. Basculer vers le haut.\n3. Prise du dos.", related=["prise_dos_nogi"], source_context="No-Gi — demi-garde")

# Enchaînements explicites (cartographie)
LINKS = [
  ("knee_shield", "knee_shield_dos", "enchainement", None),
  ("knee_shield", "knee_shield_renversement", "enchainement", None),
  ("knee_shield", "esgrima", "enchainement", None, "Enchaînement 1 (27 nov.) : Knee Shield puis Esgrima"),
  ("dogfight", "old_school", "enchainement", None),
  ("dogfight", "lean_arm_dos", "reaction", "jambe tendue"),
  ("esgrima", "esgrima_enchainement_2", "reaction", "impossible de mettre le bras en dessous"),
  ("esgrima_enchainement_2", "esgrima_enchainement_3", "reaction", "il pose sa main pour bloquer le renversement"),
  ("esgrima_enchainement_3", "esgrima", "enchainement", None, "reprendre l'Esgrima"),
  ("adversaire_se_releve", "omoplata", "enchainement", None),
  ("demi_garde_jambe_prise", "cle_jambe", "enchainement", None),
  ("projection_dos", "prise_dos_nogi", "enchainement", None),
  ("finitions_100kg", "americana", "enchainement", None),
  ("finitions_100kg", "kimura", "enchainement", None),
  ("finitions_100kg", "juji_gatame", "enchainement", None),
  ("finitions_100kg", "triangle", "enchainement", None),
]

# Référentiel externe minimal (nomenclature usuelle, descriptions rédigées par ESGRIMA, à qualifier)
REFS = [
  ("ref_juji", "Juji Gatame", ["Armbar", "Clé de bras", "Chave de braço"], "Soumissions", "Clé de coude en hyperextension, bras de l'adversaire entre les jambes.", ["juji_gatame"]),
  ("ref_triangle", "Triangle", ["Triangle Choke", "Sankaku Jime", "Triângulo"], "Soumissions", "Étranglement avec les jambes en triangle autour du cou et d'un bras.", ["triangle"]),
  ("ref_omoplata", "Omoplata", ["Ashi Sankaku Garami"], "Soumissions", "Clé d'épaule réalisée avec les jambes.", ["omoplata"]),
  ("ref_kimura", "Kimura", ["Ude Garami (inversé)", "Double wristlock"], "Soumissions", "Clé d'épaule en rotation interne, prise en figure-quatre.", ["kimura"]),
  ("ref_americana", "Americana", ["Ude Garami", "Keylock"], "Soumissions", "Clé d'épaule en rotation externe, prise en figure-quatre.", ["americana"]),
  ("ref_clock", "Clock Choke", ["Relógio"], "Soumissions", "Étranglement au col sur un adversaire en tortue, en tournant autour de lui.", ["clock_choke"]),
  ("ref_sao_paulo", "São Paulo Pass", ["Passagem São Paulo"], "Passages de garde", "Passage de garde en contrôlant le bras et en mettant l'adversaire sur la tranche.", ["sao_paulo"]),
  ("ref_knee_shield", "Knee Shield", ["Z-Guard", "Demi-garde avec bouclier du genou"], "Gardes", "Demi-garde du dessous avec le genou en bouclier entre les deux corps.", ["knee_shield"]),
  ("ref_old_school", "Old School Sweep", ["Old School"], "Renversements", "Renversement depuis la demi-garde du dessous avec underhook et contrôle de la jambe.", ["old_school"]),
  ("ref_dogfight", "Dogfight", ["Dog fight"], "Transitions", "Position à genoux face à face depuis la demi-garde avec underhook.", ["dogfight"]),
  ("ref_esgrima", "Esgrima", ["Half Guard Underhook", "Underhook"], "Gardes", "Demi-garde du dessous avec passage du bras sous l'aisselle adverse (underhook).", ["esgrima"]),
  ("ref_double_under", "Double Under Pass", ["Double unders"], "Passages de garde", "Passage avec les deux bras sous les jambes adverses en compressant le bassin.", ["double_under"]),
  ("ref_100kg", "Side Control", ["100 kg", "Cem quilos", "Contrôle latéral"], "Contrôles et immobilisations", "Immobilisation sur le côté, torse contre torse.", ["controle_sol", "finitions_100kg"]),
]

def q(v):
    if v is None:
        return "null"
    return "'" + str(v).replace("'", "''") + "'"

keys = [x["key"] for x in T]
assert len(keys) == len(set(keys))
for x in T:
    for r in x.get("related", []) + ([x["parent"]] if x.get("parent") else []):
        assert r in keys, r
for a, b, *_ in LINKS:
    assert a in keys and b in keys, (a, b)

out = ["-- ESG-0002 — bibliothèque initiale du PO (généré par supabase/seed/initial_library.py). Idempotent : ne fait rien si déjà chargée.",
       "do $$", "declare v_owner uuid; ids jsonb := '{}'::jsonb; rid uuid; tid uuid;", "begin",
       f"  select id into v_owner from auth.users where email = {q(OWNER_EMAIL)};",
       "  if v_owner is null then raise exception 'owner not found'; end if;",
       "  if exists (select 1 from public.esg_techniques where owner_id = v_owner and 'esg-0002' = any(tags)) then raise notice 'already seeded'; return; end if;"]
for x in T:
    cols = dict(owner_id="v_owner", name=q(x["name"]), name_en=q(x.get("name_en")), name_pt=q(x.get("name_pt")),
                category=q(x["category"]), technique_type=q(x["technique_type"]), position_start=q(x.get("position_start")),
                position_end=q(x.get("position_end")), gi=q(x.get("gi")), steps=q(x.get("steps")), key_points=q(x.get("key_points")),
                variants=q(x.get("variants")), opponent_reactions=q(x.get("opponent_reactions")), original_note=q(x["original_note"]),
                learned_on=(q(x["learned_on"]) + "::date") if x.get("learned_on") else "null", teacher=q(x.get("teacher")),
                source_context=q(x.get("source_context")), uncertain="true" if x.get("uncertain") else "false",
                uncertainty_note=q(x.get("uncertainty_note")), validation_status="'a_valider'", mastery="null",
                tags="array['esg-0002','notes-po']")
    out.append(f"  insert into public.esg_techniques ({', '.join(cols)}) values ({', '.join(cols.values())}) returning id into tid;")
    out.append(f"  ids := ids || jsonb_build_object({q(x['key'])}, tid);")
for x in T:
    if x.get("parent"):
        out.append(f"  update public.esg_techniques set parent_id = (ids->>{q(x['parent'])})::uuid where id = (ids->>{q(x['key'])})::uuid;")
    if x.get("related"):
        arr = ", ".join(f"(ids->>{q(r)})::uuid" for r in x["related"])
        out.append(f"  update public.esg_techniques set related_ids = array[{arr}] where id = (ids->>{q(x['key'])})::uuid;")
for a, b, kind, trig, *rest in LINKS:
    note = rest[0] if rest else None
    out.append(f"  insert into public.esg_chain_links (owner_id, from_technique_id, to_technique_id, kind, trigger_text, note) values (v_owner, (ids->>{q(a)})::uuid, (ids->>{q(b)})::uuid, {q(kind)}, {q(trig)}, {q(note)});")
for key, name, aliases, fam, desc, links in REFS:
    al = "array[" + ", ".join(q(a) for a in aliases) + "]::text[]"
    out.append(f"  select id into rid from public.esg_reference_techniques where name = {q(name)};")
    out.append(f"  if rid is null then insert into public.esg_reference_techniques (name, aliases, category, description, source_label, created_by) values ({q(name)}, {al}, {q(fam)}, {q(desc)}, 'Nomenclature usuelle JJB — à qualifier', v_owner) returning id into rid; end if;")
    for l in links:
        rel = 'liee' if l in ('controle_sol', 'finitions_100kg') else 'identique'
        out.append(f"  insert into public.esg_cross_refs (owner_id, technique_id, reference_id, relation) values (v_owner, (ids->>{q(l)})::uuid, rid, {q(rel)}) on conflict do nothing;")
out += ["end $$;"]
print("\n".join(out))
import sys
print(f"-- {len(T)} techniques, {len(LINKS)} enchaînements, {len(REFS)} références", file=sys.stderr)
