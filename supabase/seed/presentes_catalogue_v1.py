# ESGRIMA — Référentiel Culture JJB / Presentes v1 (Sprint 1.3).
# Rédaction originale. Aucun extrait, citation ni lien vidéo. Faits datés vérifiés (sources publiques indiquées).
# status 'valide' = vérifié ; 'brouillon' = à confirmer par le DT avant publication.
import json, sys

W = {
 'maeda': ('Wikipédia — Mitsuyo Maeda', 'https://en.wikipedia.org/wiki/Mitsuyo_Maeda'),
 'carlos': ('Wikipédia — Carlos Gracie', 'https://en.wikipedia.org/wiki/Carlos_Gracie'),
 'helio': ('Wikipédia — Hélio Gracie', 'https://en.wikipedia.org/wiki/H%C3%A9lio_Gracie'),
 'kimura': ('Wikipédia — Masahiko Kimura vs. Hélio Gracie', 'https://en.wikipedia.org/wiki/Masahiko_Kimura_vs._H%C3%A9lio_Gracie'),
 'ufc1': ('Wikipédia — UFC 1', 'https://en.wikipedia.org/wiki/UFC_1'),
 'mundial96': ('Wikipédia — 1996 World Jiu-Jitsu Championship', 'https://en.wikipedia.org/wiki/1996_World_Jiu-Jitsu_Championship'),
 'mundial': ('Wikipédia — World IBJJF Jiu-Jitsu Championship', 'https://en.wikipedia.org/wiki/World_IBJJF_Jiu-Jitsu_Championship'),
 'adcc': ('Wikipédia — ADCC Submission Fighting World Championship', 'https://en.wikipedia.org/wiki/ADCC_Submission_Fighting_World_Championship'),
 'ranks': ('Wikipédia — Brazilian jiu-jitsu ranking system', 'https://en.wikipedia.org/wiki/Brazilian_jiu-jitsu_ranking_system'),
 'graciranks': ('Wikipédia — Gracie jiu-jitsu ranking system', 'https://en.wikipedia.org/wiki/Gracie_jiu-jitsu_ranking_system'),
 'ibjjfgrad': ('IBJJF — mise à jour des durées minimales', 'https://ibjjf.com/news/ibjjf-minimum-graduation-period-update'),
 'bjj': ('Wikipédia — Brazilian jiu-jitsu', 'https://en.wikipedia.org/wiki/Brazilian_jiu-jitsu'),
 'ibjjf': ('Règlement IBJJF', None),
}

def g(key, cat, title, teaser, body, src=None, families=(), tags=(), status='valide'):
    s = W.get(src) if src else None
    return {'external_key': key, 'category': cat, 'title': title, 'teaser': teaser, 'body': body,
            'media_url': None, 'source_label': s[0] if s else None, 'source_url': s[1] if s else None,
            'tags': list(tags), 'families': list(families), 'status': status}

C = []
# ——— VOCABULAIRE PORTUGAIS (18)
V = [
 ('faixa', 'Faixa', 'La ceinture', '« Faixa » [fa-i-cha] désigne la ceinture. Une faixa preta est une ceinture noire, une faixa roxa une ceinture violette.'),
 ('raspagem', 'Raspagem', 'Le balayage depuis la garde', '« Raspagem » [ras-pa-jein] : le renversement réalisé depuis la garde. On dit aussi « raspar » pour le verbe : balayer son partenaire.'),
 ('passagem', 'Passagem de guarda', 'Passer la garde', 'La « passagem de guarda » consiste à contourner les jambes du partenaire pour stabiliser une position au-dessus. C’est l’objectif central du jeu « por cima », par-dessus.'),
 ('montada', 'Montada', 'La position montée', '« Montada » : assis sur le tronc du partenaire, genoux au sol. C’est l’une des positions les plus dominantes du JJB.'),
 ('costas', 'Pegar as costas', 'Prendre le dos', '« Costas » veut dire le dos. « Pegar as costas », c’est prendre le dos avec les crochets, l’une des positions les plus fortes du JJB.'),
 ('pegada', 'Pegada', 'La saisie', '« Pegada » désigne la saisie, le grip : manche, col, pantalon, ceinture. Un bon jeu de pegadas décide souvent de la suite du combat.'),
 ('finalizacao', 'Finalização', 'La soumission', '« Finalização » : la technique qui termine le combat, clé ou étranglement. On dit « finalizar » pour soumettre son partenaire.'),
 ('estrangulamento', 'Estrangulamento', 'L’étranglement', '« Estrangulamento » désigne un étranglement. On entend souvent simplement « estrangular ».'),
 ('chave', 'Chave de braço', 'La clé de bras', '« Chave » veut dire clé. La « chave de braço » est la clé de bras en extension, l’armlock.'),
 ('mataleao', 'Mata-leão', 'Le « tueur de lion »', '« Mata-leão » signifie littéralement « tue-lion ». C’est le nom brésilien de l’étranglement arrière, le rear naked choke.'),
 ('bater', 'Bater', 'Taper pour abandonner', '« Bater » : taper. Taper deux ou trois fois sur le partenaire ou le tapis signale l’abandon. On tape tôt, on tape clairement : c’est la règle d’or.'),
 ('treino', 'Treino', 'L’entraînement', '« Treino » : l’entraînement. « Bom treino ! » se dit à la fin d’une séance pour remercier ses partenaires.'),
 ('rola', 'Rolar', 'Le combat d’entraînement', '« Rolar » : faire un combat libre à l’entraînement, le randori. « Vamos rolar ? » : on roule ?'),
 ('meiaguarda', 'Meia-guarda', 'La demi-garde', '« Meia-guarda » : la demi-garde, une jambe du partenaire emprisonnée entre les siennes.'),
 ('guardafechada', 'Guarda fechada', 'La garde fermée', '« Guarda fechada » : la garde fermée, chevilles croisées dans le dos du partenaire.'),
 ('joelho', 'Joelho na barriga', 'Le genou sur le ventre', '« Joelho na barriga » : genou sur le ventre, position de contrôle mobile qui rapporte des points en compétition.'),
 ('queda', 'Queda', 'La projection', '« Queda » désigne la chute, et par extension l’amenée au sol. Travailler « as quedas », c’est travailler debout.'),
 ('tatame', 'Tatame', 'Le tapis', '« Tatame » : le tapis d’entraînement, emprunté au japonais tatami. On salue en montant et en descendant du tatame.'),
]
for k, t, te, b in V:
    C.append(g(f'voc-{k}', 'vocabulaire', t, te, b, tags=['portugais']))

# ——— DÉFINITIONS (12)
D = [
 ('garde', 'La garde', 'Le cœur du JJB', 'Être « en garde », c’est combattre sur le dos ou assis en utilisant ses jambes pour contrôler le partenaire. Cette capacité à attaquer depuis le dessous est l’une des signatures du jiu-jitsu brésilien.', ['Gardes']),
 ('100kg', 'Cem quilos (100 kg)', 'Le contrôle latéral', 'Au Brésil, le contrôle latéral est souvent appelé « cem quilos », 100 kilos : la sensation de tout le poids du partenaire posé en travers du buste.', ['Contrôles et immobilisations']),
 ('crochets', 'Les crochets', 'Contrôler le dos', 'Les crochets sont les pieds placés à l’intérieur des cuisses du partenaire quand on contrôle son dos. En compétition, ils conditionnent les points du contrôle du dos.', ['Prises du dos']),
 ('delariva', 'Garde De La Riva', 'Une garde qui porte un nom', 'La garde De La Riva tire son nom de Ricardo De La Riva, qui l’a rendue célèbre en compétition au Brésil. Le crochet se place par l’extérieur autour de la jambe avant du partenaire.', ['Gardes']),
 ('berimbolo', 'Berimbolo', 'La vrille vers le dos', 'Le berimbolo est une inversion partant le plus souvent de la garde De La Riva : on roule sous le partenaire pour arriver dans son dos. Son nom évoque un mouvement tourbillonnant.', ['Gardes', 'Prises du dos']),
 ('kimura', 'Kimura', 'Une clé qui porte un nom', 'La clé d’épaule appelée kimura porte le nom du judoka Masahiko Kimura, qui l’utilisa contre Hélio Gracie au Maracanã en 1951. En judo, on parle d’ude-garami.', ['Soumissions'], 'kimura'),
 ('omoplata', 'Omoplata', 'La clé d’épaule avec les jambes', 'L’omoplata est une clé d’épaule réalisée en enroulant les jambes autour du bras du partenaire. Elle sert aussi souvent à balayer ou à reprendre le contrôle.', ['Soumissions', 'Gardes']),
 ('triangle', 'Triangle', 'L’étranglement avec les jambes', 'Le triangle emprisonne la tête et un bras du partenaire dans un triangle formé par les jambes. En judo, c’est le sankaku-jime.', ['Soumissions']),
 ('americana', 'Americana', 'La clé de l’épaule en rotation externe', 'L’americana est une clé d’épaule en « 4 », bras du partenaire plié vers le haut. Elle se travaille souvent depuis le contrôle latéral ou la montée.', ['Soumissions']),
 ('pull', 'Tirer en garde', 'Choisir le sol', 'Tirer en garde, « puxar para a guarda », c’est s’asseoir volontairement en garde au lieu de chercher la projection. En compétition, cela ne rapporte pas de points à l’adversaire.', ['Gardes']),
 ('xguard', 'Garde X', 'Sous le centre de gravité', 'Dans la garde X, on se glisse sous le partenaire debout, une jambe croisée sur l’autre en forme de X autour de sa jambe. Elle sert surtout à le déséquilibrer et à le balayer.', ['Gardes', 'Renversements']),
 ('nogi', 'Gi et no-gi', 'Deux pratiques', 'Le JJB se pratique avec le kimono (gi), qui permet de saisir le col et les manches, ou sans (no-gi), en short et rashguard. Les saisies, le rythme et certaines règles changent.', []),
]
for row in D:
    k, t, te, b, fam = row[:5]
    src = row[5] if len(row) > 5 else None
    C.append(g(f'def-{k}', 'definition', t, te, b, src=src, families=fam))

# ——— HISTOIRE DU JJB (12 dont 1 brouillon)
H = [
 ('maeda', 'Mitsuyo Maeda, le pont entre deux mondes', 'De Hirosaki à Belém', 'Né au Japon en 1878, le judoka Mitsuyo Maeda parcourt le monde en affrontant des lutteurs et des boxeurs avant de s’installer au Brésil. Il meurt à Belém en 1941. C’est lui qui enseigne à Carlos Gracie.', 'maeda'),
 ('belem', 'Tout commence à Belém', 'À l’embouchure de l’Amazone', 'C’est à Belém, dans l’État du Pará, que Maeda s’installe et enseigne. Gastão Gracie, associé d’un cirque de la ville, y fait découvrir le combat à son fils Carlos.', 'bjj'),
 ('carlos', 'Carlos Gracie, l’aîné', 'Le fondateur', 'Carlos Gracie naît à Belém en 1902, aîné de huit enfants. Élève de Maeda, il transmet ensuite l’art à ses frères, dont Hélio, et pose les bases de ce qui deviendra le jiu-jitsu brésilien.', 'carlos'),
 ('1925', '1925, l’académie Gracie', 'Rio de Janeiro', 'La date de 1925 est retenue comme naissance du jiu-jitsu brésilien : les frères Carlos, Oswaldo, Gastão Jr. et Hélio Gracie développent et enseignent leur méthode à Rio de Janeiro.', 'bjj'),
 ('helio', 'Hélio Gracie, le plus jeune', 'Technique contre force', 'Hélio Gracie naît à Belém en 1913 et meurt à Petrópolis en 2009. Plus léger que ses adversaires, il affine une approche fondée sur le levier et le timing plutôt que sur la force.', 'helio'),
 ('maracana', 'Kimura contre Hélio, 1951', 'Au Maracanã', 'Le 23 octobre 1951, au stade du Maracanã à Rio, Hélio Gracie affronte le judoka japonais Masahiko Kimura, bien plus lourd. Kimura l’emporte au deuxième round sur une clé d’épaule qui portera ensuite son nom.', 'kimura'),
 ('kato', 'Hélio contre Kato', 'Le prélude', 'Quelques semaines avant Kimura, le 6 septembre 1951, Hélio Gracie affronte le judoka Yukio Kato au Maracanã. Le combat s’achève sans vainqueur, avant une revanche à São Paulo.', 'kimura'),
 ('ufc1', 'UFC 1, le choc', 'Denver, 12 novembre 1993', 'Le 12 novembre 1993 à Denver, Royce Gracie remporte le premier tournoi UFC en soumettant trois adversaires. Le monde découvre qu’un combattant plus léger peut gagner au sol.', 'ufc1'),
 ('rorion', 'Rorion Gracie et l’UFC', 'Aux origines du spectacle', 'L’UFC est cocréé par Rorion Gracie et le promoteur Art Davie. L’idée prolonge les défis lancés en Californie par la famille Gracie aux pratiquants d’autres arts martiaux.', 'ufc1'),
 ('mundial1996', 'Le premier Mundial', 'Rio, février 1996', 'Le premier championnat du monde de jiu-jitsu se tient les 3 et 4 février 1996 au Tijuca Tênis Clube, à Rio de Janeiro. Il est aujourd’hui considéré comme le tournoi le plus prestigieux de l’année.', 'mundial96'),
 ('longbeach', 'Le Mundial traverse l’océan', '2007, Long Beach', 'En 2007, le championnat du monde quitte le Brésil pour la première fois et s’installe à Long Beach, en Californie.', 'mundial'),
 ('adcc', 'ADCC, le sommet du grappling', 'Abu Dhabi, mars 1998', 'La première édition de l’ADCC se tient à Abu Dhabi en mars 1998, à l’initiative du cheikh Tahnoun bin Zayed. Le tournoi réunit des spécialistes de toutes les formes de lutte au sol, sans kimono.', 'adcc'),
]
for k, t, te, b, src in H:
    C.append(g(f'his-{k}', 'histoire', t, te, b, src=src))
C.append(g('his-cbjj', 'histoire', 'La CBJJ et l’IBJJF', 'Les fédérations', 'La Confédération brésilienne de jiu-jitsu (CBJJ) est fondée en 1994 sous l’impulsion de Carlos Gracie Jr. ; l’IBJJF en est l’émanation internationale.', status='brouillon'))

# ——— ARBITRAGE (11 dont 2 brouillons)
A = [
 ('points', 'Le barème des points', 'IBJJF', 'Amenée au sol, renversement et genou sur le ventre : 2 points. Passage de garde : 3 points. Montée et contrôle du dos : 4 points.', 'ibjjf'),
 ('3s', 'La règle des 3 secondes', 'Stabiliser pour marquer', 'Une position ne rapporte des points que si elle est stabilisée pendant 3 secondes. Enchaîner trop vite sans contrôler peut ne rien rapporter du tout.', 'ibjjf'),
 ('sequence', 'Les points s’additionnent', 'Une séquence, plusieurs scores', 'Un passage de garde suivi d’une montée stabilisée rapporte 3 + 4 = 7 points. C’est la position finale stabilisée qui valide la séquence.', 'ibjjf'),
 ('avantage', 'L’avantage', 'Presque, mais pas tout à fait', 'L’avantage récompense une action qui a failli marquer ou une soumission dangereuse. Il départage les combattants à égalité de points.', 'ibjjf'),
 ('duree', 'Durée des combats', 'Selon la ceinture (adultes, IBJJF)', 'En adulte, un combat dure 5 minutes en blanche, 6 en bleue, 7 en violette, 8 en marron et 10 en noire.', 'ibjjf'),
 ('slam', 'Le slam est interdit', 'Sécurité avant tout', 'Soulever un adversaire qui vous tient en garde et le projeter violemment au sol est interdit : c’est une disqualification.', 'ibjjf'),
 ('heelhook', 'Talons et kimono', 'Clés de jambe et ceintures', 'La clé de talon (heel hook) est interdite en kimono dans les compétitions IBJJF. En no-gi, elle n’est autorisée que pour les catégories avancées.', 'ibjjf'),
 ('tap', 'L’abandon', 'Taper, dire ou crier', 'Taper du plat de la main, dire « stop » ou crier : tout signal clair d’abandon met fin au combat. L’arbitre peut aussi l’arrêter pour protéger un athlète.', 'ibjjf'),
 ('pullguard', 'Tirer en garde ne rapporte rien', 'Ni point ni pénalité', 'S’asseoir en garde n’offre aucun point à l’adversaire, mais celui qui tire la garde renonce à marquer l’amenée au sol.', 'ibjjf'),
]
for k, t, te, b, src in A:
    C.append(g(f'arb-{k}', 'arbitrage', t, te, b, src=src))
C.append(g('arb-penalites', 'arbitrage', 'L’échelle des pénalités', 'Passivité et fautes', 'Les pénalités s’additionnent au fil des fautes (passivité, fuite de la zone, saisies interdites) et peuvent aller jusqu’à la disqualification. Barème exact à vérifier dans la version en vigueur du règlement.', status='brouillon'))
C.append(g('arb-sortie', 'arbitrage', 'Fuir la zone de combat', 'Une faute coûteuse', 'Sortir volontairement de la zone pour éviter un renversement ou une amenée au sol donne les points correspondants à l’adversaire, en plus d’une pénalité.', status='brouillon'))

# ——— EXPLICATIONS TECHNIQUES (12)
E = [
 ('posture', 'La posture dans la garde fermée', 'Dos droit, tête haute', 'Dans la garde fermée du partenaire, garder le dos droit et les hanches basses limite ses attaques. Les mains se placent sur ses hanches ou sa ceinture, pas loin devant.', ['Passages de garde', 'Gardes']),
 ('frames', 'Les cadres (frames)', 'Des os, pas des muscles', 'Pour créer de l’espace sous un contrôle, on aligne avant-bras et tibias comme des étais plutôt que de pousser. Le cadre tient la distance, la hanche crée l’espace.', ['Évasions et défenses']),
 ('fuga', 'Fuga de quadril', 'L’escape de hanche', 'La fuga de quadril (crevette) déplace la hanche hors de l’axe du partenaire. C’est le mouvement de base de presque toutes les sorties de position.', ['Évasions et défenses']),
 ('underhook', 'Le sous-bras en demi-garde', 'Gagner la bataille des bras', 'En demi-garde par dessous, obtenir le sous-bras côté jambe prise permet de se mettre sur le côté et d’ouvrir les renversements. Sans lui, on finit souvent écrasé à plat.', ['Gardes', 'Renversements']),
 ('kimuragrip', 'La saisie kimura', 'Une prise, plusieurs options', 'La saisie en figure-4 sur le poignet sert à finaliser, mais aussi à contrôler, renverser ou prendre le dos. On la retrouve dans presque toutes les positions.', ['Soumissions']),
 ('choke', 'Bien placer un étranglement', 'Les côtés du cou', 'Un étranglement efficace comprime les côtés du cou plutôt que la trachée. La précision du placement compte plus que la force : on serre en fin de mouvement, pas avant.', ['Soumissions']),
 ('pressure', 'Passer en pression ou en vitesse', 'Deux familles de passages', 'Les passages en pression écrasent la garde et immobilisent les hanches. Les passages en vitesse contournent les jambes avant que la garde ne se reforme. Les meilleurs alternent les deux.', ['Passages de garde']),
 ('armbarmount', 'Clé de bras depuis la montée', 'Les genoux serrés', 'Pour finaliser une clé de bras, les genoux se serrent sur le bras et les hanches se lèvent doucement, pouce du partenaire vers le haut. On contrôle avant de tirer.', ['Soumissions']),
 ('seatbelt', 'La ceinture de sécurité', 'Contrôler le dos', 'Au dos, un bras passe par-dessus l’épaule et l’autre sous l’aisselle, mains jointes : c’est la « ceinture de sécurité ». Elle tient le partenaire pendant qu’on place les crochets.', ['Prises du dos']),
 ('base', 'La base', 'Ne pas se faire renverser', 'Avoir de la base, c’est garder ses appuis larges et son poids centré pour résister aux renversements. Mains et pieds bien répartis valent mieux qu’une position figée.', ['Passages de garde', 'Contrôles et immobilisations']),
 ('grips', 'Gagner la bataille des grips', 'Avant toute technique', 'Celui qui contrôle les saisies dicte le combat. Casser les grips du partenaire avant d’imposer les siens évite de subir sa garde ou sa projection.', ['Combat debout', 'Gardes']),
 ('lapel', 'Le revers du kimono', 'Une arme à part entière', 'En gi, le revers du kimono peut servir à contrôler, renverser ou étrangler. Toute une famille de gardes exploite cette possibilité absente du no-gi.', ['Gardes']),
]
for k, t, te, b, fam in E:
    C.append(g(f'tec-{k}', 'explication', t, te, b, families=fam))

# ——— CONCEPTS PÉDAGOGIQUES (10)
P = [
 ('position', 'Position avant soumission', 'Le principe fondateur', 'On sécurise d’abord une position stable, puis on cherche la soumission. Une finalisation tentée sans contrôle offre souvent la position au partenaire.'),
 ('drill', 'Le drill', 'Répéter pour automatiser', 'Le drill répète une technique à faible résistance pour l’ancrer. Quelques répétitions de qualité, lentes puis rapides, valent mieux qu’une longue série distraite.'),
 ('specifique', 'L’entraînement spécifique', 'Le combat sur une position', 'Partir d’une position donnée (garde, dos, demi-garde) avec un objectif précis pour chacun permet de travailler beaucoup une situation en peu de temps.'),
 ('carnet', 'Tenir son carnet', 'Ce qu’ESGRIMA fait pour toi', 'Noter ce qui a été vu, ce qui a marché et ce qui a coincé transforme chaque séance en progression. Trois lignes suffisent, à chaud.'),
 ('enchainement', 'Penser en enchaînements', 'Une technique en appelle une autre', 'Chaque attaque provoque une réaction. Préparer la technique suivante pour cette réaction transforme une tentative isolée en système.'),
 ('defense', 'Apprendre à défendre tôt', 'Survivre pour progresser', 'Les premières années, savoir survivre dessous et sortir des mauvaises positions donne la sérénité nécessaire pour apprendre le reste.'),
 ('partenaire', 'Le partenaire, pas l’adversaire', 'On progresse à deux', 'À l’entraînement, le partenaire prête son corps pour qu’on apprenne. Contrôler son intensité, surtout sur les clés, c’est le respecter et pouvoir revenir demain.'),
 ('jeu', 'Construire son jeu', 'Quelques positions maîtrisées', 'Mieux vaut quelques positions travaillées en profondeur qu’un catalogue survolé. On élargit ensuite à partir de ce noyau.'),
 ('video', 'Se filmer', 'Le regard extérieur', 'Filmer un combat d’entraînement révèle des habitudes invisibles sur le tapis : posture, grips, temps morts. Une minute revue vaut parfois une séance.'),
 ('repos', 'La récupération fait partie de l’entraînement', 'Écouter son corps', 'Le sommeil, l’hydratation et les jours sans tapis permettent au corps d’assimiler la charge. S’entraîner fatigué ou blessé augmente le risque sans accélérer la progression.'),
]
for k, t, te, b in P:
    C.append(g(f'ped-{k}', 'concept', t, te, b))

# ——— CEINTURES ET GRADES (en Définitions / Histoire, 7)
B = [
 ('def-ceintures', 'definition', 'Les ceintures adultes', 'Cinq couleurs', 'Le système adulte compte cinq couleurs : blanche, bleue, violette, marron et noire. Au-delà viennent les ceintures corail et rouge.', 'ranks'),
 ('def-ages', 'definition', 'Âges minimum', 'Règles IBJJF', 'Selon l’IBJJF : bleue et violette à partir de 16 ans, marron à 18 ans, noire à 19 ans.', 'ranks'),
 ('def-temps', 'definition', 'Temps minimum par ceinture', 'Adultes, IBJJF', 'Pour les adultes : au moins 2 ans en bleue, 18 mois en violette et 1 an en marron avant de passer à la ceinture suivante.', 'ranks'),
 ('anc-champion', 'anecdote', 'L’exception des champions du monde', 'Brûler les étapes', 'Depuis 2022, un adulte champion du monde IBJJF en bleue, violette ou marron n’a plus de durée minimale à respecter dans cette ceinture.', 'ibjjfgrad'),
 ('def-corail', 'definition', 'La ceinture corail', 'Après des décennies de noire', 'La ceinture rouge et noire correspond au 7e degré de ceinture noire, la rouge et blanche au 8e. Le nom évoque les couleurs du serpent corail.', 'graciranks'),
 ('def-rouge', 'definition', 'La ceinture rouge', 'Le grade des maîtres', 'Les 9e et 10e degrés se portent en ceinture rouge. Le 10e degré a été réservé aux pionniers de la famille Gracie ; aucun 10e degré n’est vivant aujourd’hui.', 'ranks'),
 ('def-degres', 'definition', 'Les barrettes', 'Les petites étapes', 'Avant chaque nouvelle ceinture, des barrettes (« graus ») marquent la progression. Leur attribution dépend du professeur.', None),
]
for k, cat, t, te, b, src in B:
    C.append(g(k, cat, t, te, b, src=src))

# ——— ANECDOTES (9)
N = [
 ('caxinguele', 'Caxinguelê', 'Le surnom d’Hélio', 'Hélio Gracie était surnommé « Caxinguelê », l’écureuil, et « O Caçula », le cadet de la fratrie.', 'helio'),
 ('judo', 'Judo ou jiu-jitsu ?', 'Une question de mots', 'Hélio Gracie a raconté n’avoir découvert le mot « judo » que dans les années 1950 : Maeda appelait simplement son art « jiu-jitsu ».', 'bjj'),
 ('jimmerson', 'Un seul gant de boxe', 'UFC 1', 'Lors de l’UFC 1, le boxeur Art Jimmerson affronte Royce Gracie avec un seul gant de boxe. Royce l’emporte par soumission.', 'ufc1'),
 ('arbitres', 'Des arbitres de vale tudo', 'UFC 1', 'Les arbitres de l’UFC 1 étaient deux Brésiliens rompus au vale tudo, João Alberto Barreto et Hélio Vigio.', 'ufc1'),
 ('prime', '50 000 dollars', 'Le prix de l’UFC 1', 'Le vainqueur du tournoi de l’UFC 1 recevait 50 000 dollars. Royce Gracie a gagné ses trois combats par soumission.', 'ufc1'),
 ('maracana', 'Un stade pour la Coupe du monde', 'Le décor de 1951', 'Le Maracanã, cadre du combat Kimura contre Hélio Gracie, avait été construit pour la Coupe du monde de football de 1950.', 'kimura'),
 ('conde', 'Conde Koma', 'Le comte du combat', 'Au Brésil, Mitsuyo Maeda était surnommé « Conde Koma », et fut naturalisé brésilien sous le nom d’Otávio Maeda.', 'maeda'),
 ('2002', 'L’hommage de 2002', 'Judo contre JJB, cinquante ans après', 'En 2002, un combat entre le judoka Hidehiko Yoshida et Royce Gracie est organisé en hommage au duel Kimura–Hélio de 1951.', None),
 ('cirque', 'Un cirque à Belém', 'Là où tout s’est joué', 'Gastão Gracie, père de Carlos, était associé d’un cirque à Belém : c’est dans ce contexte que la famille croise la route de Maeda.', 'bjj'),
]
for k, t, te, b, src in N:
    C.append(g(f'anc-{k}', 'anecdote', t, te, b, src=src, status='valide' if src else 'brouillon'))

# ——— CULTURE BRÉSILIENNE (7)
K = [
 ('acai', 'Açaí', 'Le carburant des tatamis', 'L’açaí est une baie de palmier amazonien, très consommée au Pará, région de Belém. Servie en bol glacé, elle est devenue une boisson associée aux académies de jiu-jitsu.'),
 ('capoeira', 'Capoeira', 'L’autre art brésilien', 'La capoeira mêle combat, musique et acrobaties, dans une ronde (« roda ») rythmée par le berimbau. Née de la culture afro-brésilienne, elle est un symbole national.'),
 ('berimbau', 'Berimbau', 'Le chef d’orchestre de la roda', 'Le berimbau est un arc musical à une corde, avec une calebasse comme caisse de résonance. Dans la capoeira, il donne le rythme et le style du jeu.'),
 ('carioca', 'Carioca', 'Les gens de Rio', 'Un « carioca » est un habitant de la ville de Rio de Janeiro, berceau du jiu-jitsu brésilien moderne.'),
 ('saudade', 'Saudade', 'Un mot intraduisible', 'La « saudade » exprime le manque mêlé de tendresse pour quelqu’un ou quelque chose d’absent. Un mot très brésilien, et très portugais.'),
 ('valetudo', 'Vale tudo', 'Tout est permis', '« Vale tudo » signifie « tout est permis ». Ces combats au Brésil, avec très peu de règles, ont servi de terrain d’épreuve au jiu-jitsu bien avant le MMA.'),
 ('para', 'Le Pará', 'La porte de l’Amazonie', 'L’État du Pará, au nord du Brésil, a pour capitale Belém. C’est là que la famille Gracie rencontre le jiu-jitsu de Maeda.'),
]
for k, t, te, b in K:
    C.append(g(f'cul-{k}', 'culture', t, te, b))

# ——— PORTRAITS DE CHAMPIONS (5 dont 2 brouillons)
C.append(g('cha-royce', 'champion', 'Royce Gracie', 'Le visage de l’UFC 1', 'Fils d’Hélio, Royce Gracie remporte le premier tournoi UFC en 1993 face à des adversaires plus lourds, en trois soumissions. Il devient le premier à gagner trois tournois UFC.', src='ufc1'))
C.append(g('cha-helio', 'champion', 'Hélio Gracie', 'Le stratège léger', 'Plus léger que la plupart de ses adversaires, Hélio Gracie a bâti sa réputation sur des défis contre des combattants plus lourds, jusqu’au duel de 1951 face à Kimura.', src='helio'))
C.append(g('cha-buchecha', 'champion', 'Marcus « Buchecha » Almeida', 'Le recordman des Mundiaux', 'Marcus Almeida, dit Buchecha, est l’athlète le plus titré de l’histoire des championnats du monde IBJJF en ceinture noire.', src='mundial'))
C.append(g('cha-marcelo', 'champion', 'Marcelo Garcia', 'Garde X et arm drag', 'Marcelo Garcia a marqué les années 2000 par sa garde X, ses arm drags et ses étranglements guillotine, avec plusieurs titres à l’ADCC et aux Mundiaux.', status='brouillon'))
C.append(g('cha-kimura', 'champion', 'Masahiko Kimura', 'L’adversaire légendaire', 'Judoka japonais réputé, Masahiko Kimura a battu Hélio Gracie au Maracanã en 1951. La clé d’épaule qu’il utilisa porte depuis son nom.', src='kimura'))

# ——— LIVRES (3)
C.append(g('liv-university', 'livre', 'Jiu-Jitsu University', 'Saulo Ribeiro', 'Un livre de technique organisé par ceinture, de la survie en blanche au jeu de ceinture noire. Une référence pour structurer son apprentissage.'))
C.append(g('liv-theory', 'livre', 'Brazilian Jiu-Jitsu: Theory and Technique', 'Renzo et Royler Gracie', 'Un manuel de référence qui présente les principes et les techniques fondamentales du jiu-jitsu brésilien, par deux membres de la famille Gracie.'))
C.append(g('liv-rubber', 'livre', 'Mastering the Rubber Guard', 'Eddie Bravo', 'Un livre consacré à la « rubber guard », une garde haute développée par Eddie Bravo pour le combat sans kimono.'))

# ——— VIDÉOS : méthode (3, sans lien)
C.append(g('vid-observer', 'video', 'Regarder un combat autrement', 'Une méthode simple', 'Choisis un seul athlète et une seule question : où sont ses mains ? Où sont ses hanches ? Revoir le même échange trois fois avec une question différente apprend plus qu’un combat entier.'))
C.append(g('vid-ralenti', 'video', 'Le ralenti, ton meilleur professeur', 'Décomposer', 'Sur une technique en vidéo, passe en vitesse réduite et repère le premier mouvement : souvent un grip ou un placement de pied invisible à vitesse normale.'))
C.append(g('vid-ressource', 'video', 'Ajoute tes vidéos aux capsules', 'Dans ESGRIMA', 'Une vidéo rangée dans la bonne capsule se retrouve en un geste avant le cours. Ajoute-la depuis l’onglet Ressources et note-la en étoiles.'))

# ——— RESSOURCES PÉDAGOGIQUES (3)
C.append(g('res-3lignes', 'ressource', 'La fiche en 3 lignes', 'Après chaque séance', 'Ce que j’ai vu. Ce qui a marché. Ce que je retravaille. Trois lignes dictées en sortant du tatami suffisent à ne rien perdre.'))
C.append(g('res-objectif', 'ressource', 'Un objectif par mois', 'Se concentrer', 'Choisis une position à améliorer ce mois-ci et ramène-y chaque combat d’entraînement. La progression devient visible et motivante.'))
C.append(g('res-questions', 'ressource', 'Poser la bonne question', 'Au professeur', 'Plutôt que « comment je fais ? », demande « que fais-tu quand il réagit comme ça ? ». La réponse t’apprend un enchaînement entier.'))

DROP = {'arb-pullguard', 'def-degres', 'voc-queda', 'voc-tatame', 'ped-jeu', 'ped-repos', 'tec-lapel', 'tec-base', 'anc-2002', 'cul-saudade', 'cul-para', 'vid-ressource', 'anc-cirque'}
C = [c for c in C if c['external_key'] not in DROP]
keys = [c['external_key'] for c in C]
assert len(keys) == len(set(keys)), 'clés en double'
if __name__ == '__main__':
    print(json.dumps(C, ensure_ascii=False))
