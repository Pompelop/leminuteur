# -*- coding: utf-8 -*-
"""Contenu des pages générées par build-pages.py."""


def S(n, d, snd="soft"):
    return {"n": n, "d": d, "snd": snd}


def cfg(steps, cycles=1, prep=0, warn=0):
    return {"steps": steps, "cycles": cycles, "loop": False, "auto": True, "prep": prep, "warn": warn, "over": False}


SEQS = {
    "pomodoro": cfg([S("Travail", "25"), S("Pause", "5", "bell"), S("Travail", "25"), S("Pause", "5", "bell"),
                     S("Travail", "25"), S("Pause", "5", "bell"), S("Travail", "25"), S("Pause longue", "15", "bell")]),
    "pomodoro50": cfg([S("Travail", "50"), S("Pause", "10", "bell")], 3),
    "revision": cfg([S("Révision", "45"), S("Pause", "15", "bell")], 3),
    "tabata": cfg([S("Effort", "0,20", "bip"), S("Repos", "0,10", "bip")], 8, prep=5),
    "hiit": cfg([S("Effort", "0,40", "bip"), S("Repos", "0,20", "bip")], 8, prep=5, warn=10),
    "boxe": cfg([S("Round", "3", "bell"), S("Repos", "1", "bell")], 6, prep=10, warn=10),
    "respi478": cfg([S("Inspirer", "0,04", "bip"), S("Retenir", "0,07", "bip"), S("Expirer", "0,08", "bip")], 4),
    "carree": cfg([S("Inspirer", "0,04", "bip"), S("Retenir", "0,04", "bip"), S("Expirer", "0,04", "bip"), S("Vide", "0,04", "bip")], 5),
    "brossage": cfg([S("Haut gauche", "0,30", "bip"), S("Haut droite", "0,30", "bip"), S("Bas gauche", "0,30", "bip"), S("Bas droite", "0,30", "bip")]),
    "enfant": cfg([S("Devoirs", "15"), S("Pause", "5", "bell")], 3),
}


def D(slug, val, name, grp, clock, blurb, lead, uses, tip, faq, desc, tags=None, title=None, h1=None):
    return dict(slug=slug, val=val, name=name, grp=grp, clock=clock, blurb=blurb, lead=lead, uses=uses,
                tip=tip, faq=faq, desc=desc, tags=tags or [], title=title, h1=h1)


DURATIONS = [
    D("10-secondes", "0,10", "10 secondes", "s", "00:10", "un décompte de départ, une respiration, un défi éclair.",
      "Dix secondes : le temps d'un décompte avant un départ, d'une respiration profonde ou d'une réponse rapide.",
      ["Lancer un décompte avant un jeu, un exercice ou une photo.", "Donner dix secondes pour répondre à une question.",
       "Tenir une posture ou un équilibre le temps du décompte.", "Se laisser une courte pause avant de reprendre."],
      ("Astuce", "En plein écran, le chiffre reste lisible de loin : pratique pour un décompte devant un groupe. Une pression sur la barre d'espace lance le minuteur sans toucher la souris."),
      [("Comment avoir un minuteur plus court que 10 secondes ?", "Tapez par exemple <strong>0,05</strong> dans le champ : le chiffre après la virgule compte les secondes, donc 0,05 donne 5 secondes.")],
      "Minuteur 10 secondes en ligne, prêt à démarrer : un décompte rapide en plein écran. Gratuit, sans inscription, sans téléchargement.",
      tags=["minuteur 10 s", "décompte 10 secondes", "compte à rebours 10 secondes"]),
    D("15-secondes", "0,15", "15 secondes", "s", "00:15", "une présentation éclair, un tour de jeu ou une pause courte.",
      "Quinze secondes : un tour de jeu, une présentation éclair ou un court temps de réflexion.",
      ["Limiter le temps de réponse dans un quiz ou un jeu de société.", "Faire un tour de table très rapide.",
       "Tenir une position d'étirement.", "Marquer une transition entre deux activités."],
      ("Astuce", "Pour un jeu de groupe, posez le téléphone ou l'ordinateur au milieu et passez en plein écran : tout le monde voit le temps qui reste."),
      [("Comment faire un tour de jeu de 15 secondes ?", "Lancez le minuteur à chaque nouveau joueur avec la barre d'espace, puis appuyez sur <kbd>R</kbd> pour remettre le temps à 15 secondes.")],
      "Minuteur 15 secondes en ligne : un compte à rebours court pour les jeux, les quiz et les exercices. Gratuit, sans inscription, sans téléchargement.",
      tags=["minuteur 15 s", "timer 15 secondes jeu"]),
    D("20-secondes", "0,20", "20 secondes", "s", "00:20", "le lavage des mains, un effort de Tabata ou un gainage.",
      "Vingt secondes : la durée recommandée au minimum pour se laver les mains, et celle d'un effort dans un entraînement Tabata.",
      ["Se laver les mains en prenant le temps de frotter (au moins 20 secondes selon les recommandations sanitaires).",
       "Tenir une planche ou un gainage court.", "Faire un effort dans une série d'intervalles.", "Fixer un point à distance pour reposer ses yeux."],
      ("Pour le Tabata", "Le Tabata alterne 20 secondes d'effort et 10 secondes de repos, huit fois de suite. Le <a href=\"{seq:tabata}\">modèle Tabata</a> du mode avancé enchaîne tout seul les efforts et les repos, avec des bips."),
      [("Quelle est la règle des 20-20-20 pour les yeux ?", "Toutes les 20 minutes devant un écran, regardez pendant 20 secondes un objet situé à environ 6 mètres. Le minuteur de 20 secondes sert pour la dernière étape.")],
      "Minuteur 20 secondes en ligne : lavage des mains, gainage, effort de Tabata. Gratuit, en plein écran.",
      tags=["minuteur lavage des mains", "minuteur tabata 20 secondes"]),
    D("30-secondes", "0,30", "30 secondes", "s", "00:30", "un gainage, un étirement ou un pitch éclair.",
      "Une demi-minute : un étirement, un gainage, un pitch ou un tour de jeu bien cadré.",
      ["Tenir un étirement ou une planche.", "Présenter une idée en trente secondes (le « pitch d'ascenseur » va souvent plus long, mais le format court force à l'essentiel).",
       "Chronométrer un tour dans un jeu de mots ou de devinettes.", "Mesurer un temps de repos entre deux séries."],
      ("Astuce", "Pour un circuit en salle ou à la maison, enchaînez effort et repos avec le mode avancé : vous réglez les étapes une fois et le minuteur sonne à chaque changement."),
      [("Comment faire 30 secondes d'effort puis 30 secondes de repos ?", "Ouvrez le menu, choisissez <strong>Avancé</strong>, créez deux étapes de <strong>0,30</strong> (30 secondes) et mettez la répétition que vous voulez.")],
      "Minuteur 30 secondes en ligne : compte à rebours court en plein écran pour le sport, les jeux et les exposés. Gratuit.",
      tags=["minuteur 30 s", "chrono 30 secondes", "timer 30 sec"]),
    D("45-secondes", "0,45", "45 secondes", "s", "00:45", "un circuit de sport, un tour de parole ou une série d'efforts.",
      "Quarante-cinq secondes : une durée courante pour un exercice de circuit ou un temps de parole court.",
      ["Un exercice dans un circuit training (45 secondes d'effort, 15 de repos).", "Un temps de parole imposé dans un tour de table.",
       "Un temps de pose en dessin ou en photographie.", "Une série de pompes, de squats ou de fentes."],
      ("Astuce", "Le circuit 45/15 se règle en deux étapes dans le mode avancé : <strong>0,45</strong> pour l'effort, <strong>0,15</strong> pour le repos, répétées autant de fois que de tours."),
      [("Comment écrire 45 secondes dans le champ ?", "Tapez <strong>0,45</strong> : le zéro est le nombre de minutes, et 45 le nombre de secondes.")],
      "Minuteur 45 secondes en ligne : un compte à rebours pour les circuits de sport et les tours de parole. Gratuit, sans inscription, sans téléchargement.",
      tags=["minuteur 45 s", "circuit training minuteur"]),
    D("90-secondes", "1,30", "90 secondes", "s", "01:30", "une pause de repos, un exposé court ou un temps de pose.",
      "Quatre-vingt-dix secondes, soit une minute trente : un repos entre deux séries, un exposé court ou un temps de pose.",
      ["Se reposer entre deux séries de musculation (60 à 90 secondes sont courants).", "Chronométrer un exposé très court.",
       "Laisser agir un produit (masque, soin) le temps indiqué.", "Faire chauffer un plat au micro-ondes en surveillant le temps."],
      ("Astuce", "Ce minuteur est réglé sur <strong>1,30</strong> : une minute et trente secondes. Dans le champ, le chiffre après la virgule compte les secondes."),
      [("90 secondes, est-ce 1,5 ou 1,30 dans le champ ?", "Il faut taper <strong>1,30</strong> : la virgule sépare les minutes des secondes (et non une fraction décimale). 1,5 donnerait 1 minute et 5 secondes.")],
      "Minuteur 90 secondes (1 minute 30) en ligne : un compte à rebours pour le repos entre séries, les soins et les exposés. Gratuit.",
      tags=["minuteur 1 minute 30", "minuteur 1min30", "chrono 1 minute 30"], title="Minuteur 90 secondes (1 min 30) en ligne : gratuit"),
    D("1-minute", "1", "1 minute", "m", "01:00", "un exercice, une respiration ou une prise de parole éclair.",
      "Une minute : le temps d'une respiration profonde, d'un exercice court ou d'une prise de parole éclair.",
      ["Faire une minute de respiration ou de relaxation.", "Tenir une planche ou un étirement.", "Laisser infuser un thé vert très léger ou poser un masque.",
       "Chronométrer une prise de parole, un défi ou une réponse."],
      ("Astuce", "Une minute suffit pour casser une tension : fermez les yeux, respirez lentement, et laissez le minuteur sonner à votre place."),
      [("Comment répéter automatiquement une minute ?", "Dans le mode avancé, créez une étape d'une minute et réglez la répétition, ou cochez « en boucle » pour qu'elle recommence sans fin.")],
      "Minuteur 1 minute en ligne : un compte à rebours d'une minute, gratuit et en plein écran.",
      tags=["minuteur 1 min", "timer 1 minute", "chrono 1 minute"]),
    D("2-minutes", "2", "2 minutes", "m", "02:00", "le brossage des dents, la règle des deux minutes ou une pause courte.",
      "Deux minutes : la durée recommandée pour se brosser les dents, et un bon format pour se lancer dans une tâche.",
      ["Se brosser les dents (2 minutes, matin et soir, est la durée habituellement conseillée par les dentistes).", "Appliquer la « règle des deux minutes » : si une tâche prend moins de deux minutes, on la fait tout de suite.",
       "Se tenir dans une posture d'étirement.", "Faire une courte pause entre deux activités."],
      ("Pour le brossage", "Un modèle pour apprendre aux enfants : <a href=\"{seq:brossage}\">30 secondes par zone</a> (haut gauche, haut droite, bas gauche, bas droite). Voir aussi la page <a href=\"/minuteur-brossage-dents/\">minuteur brossage de dents</a>."),
      [("Combien de temps faut-il se brosser les dents ?", "La plupart des recommandations parlent de deux minutes, deux fois par jour. Mieux vaut suivre l'avis de votre dentiste.")],
      "Minuteur 2 minutes en ligne : brossage des dents, pause courte, tâche rapide. Compte à rebours gratuit, plein écran.",
      tags=["minuteur brossage dents 2 minutes", "minuteur 2 min", "timer 2 minutes"]),
    D("3-minutes", "3", "3 minutes", "m", "03:00", "un œuf à la coque, une infusion ou un exposé de trois minutes.",
      "Trois minutes : un œuf à la coque, une infusion courte ou un exposé qui va droit au but.",
      ["Cuire un œuf à la coque (environ 3 minutes une fois l'eau bouillante).", "Laisser infuser un thé vert ou un thé blanc.",
       "Préparer un exposé de trois minutes, à la manière du concours « Ma thèse en 180 secondes ».", "S'accorder une courte pause."],
      ("Astuce cuisine", "Plongez l'œuf dans l'eau déjà bouillante, lancez le minuteur à ce moment-là, puis passez-le sous l'eau froide à la sonnerie. Plus de détails sur la page <a href=\"/minuteur-oeuf/\">minuteur œuf</a>."),
      [("Combien de temps pour un œuf à la coque ?", "Environ 3 minutes dans l'eau bouillante pour un œuf de taille moyenne sorti du réfrigérateur ; un peu moins s'il est à température ambiante.")],
      "Minuteur 3 minutes en ligne : œuf à la coque, infusion, exposé. Compte à rebours gratuit, plein écran.",
      tags=["minuteur oeuf coque 3 minutes", "minuteur 3 min", "timer 3 minutes"]),
    D("4-minutes", "4", "4 minutes", "m", "04:00", "un entraînement Tabata, un thé noir ou une pause.",
      "Quatre minutes : la durée d'un entraînement Tabata complet, ou d'une infusion de thé noir.",
      ["Faire un entraînement Tabata : 8 séries de 20 secondes d'effort et 10 secondes de repos font 4 minutes.", "Infuser un thé noir (3 à 5 minutes selon la variété).",
       "Se reposer ou méditer le temps d'une courte pause.", "Faire cuire des aliments très rapides, comme certains légumes à la vapeur."],
      ("Tabata", "Pour un Tabata prêt à l'emploi, le <a href=\"{seq:tabata}\">modèle Tabata du mode avancé</a> alterne effort et repos et vous prévient par un bip."),
      [("Qu'est-ce qu'un Tabata ?", "C'est un entraînement par intervalles de 4 minutes : 20 secondes d'effort maximal, 10 secondes de repos, répétés 8 fois.")],
      "Minuteur 4 minutes en ligne : Tabata, thé noir, pause. Compte à rebours gratuit, plein écran.",
      tags=["minuteur tabata 4 minutes", "minuteur 4 min"]),
    D("5-minutes", "5", "5 minutes", "m", "05:00", "une pause, des étirements ou un tour de parole.",
      "Cinq minutes : une pause, des étirements, ou le temps qu'il faut pour se mettre au travail sans se dire « plus tard ».",
      ["Faire une pause entre deux séances de travail, par exemple après 25 minutes de Pomodoro.", "S'étirer ou marcher un peu.",
       "Se forcer à commencer une tâche : « je m'y mets cinq minutes seulement ».", "Laisser infuser un thé noir ou un rooibos court."],
      ("Astuce", "La « règle des cinq minutes » aide à commencer : on se promet de travailler cinq minutes seulement. Souvent, on continue ensuite sans effort."),
      [("Comment passer de 5 minutes à 25 minutes ?", "Cliquez sur un préréglage du minuteur, ou tapez <strong>25</strong> dans le champ puis Entrée. La page <a href=\"/minuteurs/25-minutes/\">minuteur 25 minutes</a> est déjà réglée.")],
      "Minuteur 5 minutes en ligne : pause, étirements, démarrage d'une tâche. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 5 min", "timer 5 minutes", "minuteur pause 5 minutes"]),
    D("6-minutes", "6", "6 minutes", "m", "06:00", "un œuf mollet, une infusion ou un exercice court.",
      "Six minutes : la cuisson d'un œuf mollet, une infusion de tisane ou une séance d'exercice courte.",
      ["Cuire un œuf mollet (environ 6 minutes dans l'eau bouillante).", "Infuser un thé oolong ou un rooibos.", "Faire une courte séance de gym ou d'abdos.", "Se concentrer sur une tâche rapide."],
      ("Astuce cuisine", "Le temps de cuisson dépend de la taille de l'œuf et de sa température de départ. Pour un œuf mollet, comptez environ 6 minutes puis refroidissez-le tout de suite dans l'eau froide."),
      [("Quelle est la différence entre œuf coque, mollet et dur ?", "À partir de l'ébullition : environ 3 minutes pour un œuf à la coque, 6 minutes pour un mollet, 9 à 10 minutes pour un œuf dur.")],
      "Minuteur 6 minutes en ligne : œuf mollet, infusion, exercice. Compte à rebours gratuit, plein écran.",
      tags=["minuteur oeuf mollet 6 minutes", "minuteur 6 min"]),
    D("7-minutes", "7", "7 minutes", "m", "07:00", "un entraînement court, une pause ou une cuisson rapide.",
      "Sept minutes : une séance d'exercice express, une pause ou une cuisson rapide.",
      ["Faire une séance d'exercice courte (un enchaînement de type « entraînement de 7 minutes »).", "Cuire des œufs mollets fermes ou des légumes à la vapeur.",
       "Se concentrer sur une tâche courte.", "Prendre une pause lecture ou une pause respiration."],
      ("Astuce", "Pour une séance d'une dizaine d'exercices, créez dans le mode avancé une étape d'effort de <strong>0,30</strong> et une étape de repos de <strong>0,10</strong>, et répétez-les."),
      [("Peut-on régler un minuteur sur 7 minutes 30 ?", "Oui : tapez <strong>7,30</strong> dans le champ (7 minutes et 30 secondes).")],
      "Minuteur 7 minutes en ligne : entraînement court, pause, cuisson rapide. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 7 min", "timer 7 minutes"]),
    D("8-minutes", "8", "8 minutes", "m", "08:00", "des pâtes fines, une courte méditation ou un rangement.",
      "Huit minutes : des pâtes fines, une courte méditation ou un petit rangement.",
      ["Cuire des pâtes fines, des vermicelles ou des légumes (voir toujours l'emballage).", "Faire une courte méditation ou un exercice de respiration.",
       "Ranger une pièce en un temps limité.", "Se concentrer sur un devoir ou un mail."],
      ("Astuce", "Pour cuire des pâtes, lancez le minuteur quand l'eau bout à nouveau après l'ajout des pâtes, et goûtez une minute avant la fin."),
      [("Comment savoir le temps de cuisson exact des pâtes ?", "Il est indiqué sur l'emballage, en général entre 8 et 12 minutes. Le minuteur sert à le suivre sans regarder l'horloge.")],
      "Minuteur 8 minutes en ligne : cuisson des pâtes, méditation, rangement. Compte à rebours gratuit, plein écran.",
      tags=["minuteur cuisson pâtes 8 minutes", "minuteur 8 min"]),
    D("10-minutes", "10", "10 minutes", "m", "10:00", "un rangement express, un œuf dur ou une courte séance d'écriture.",
      "Dix minutes : un œuf dur, un rangement express, une marche ou une séance d'écriture sans pause.",
      ["Cuire un œuf dur (environ 10 minutes une fois l'eau bouillante).", "Ranger ou nettoyer une pièce en un temps limité.",
       "Écrire sans s'arrêter, pour vaincre la page blanche.", "Faire une courte méditation ou une marche."],
      ("La règle des dix minutes", "Pour une tâche qu'on repousse, promettez-vous dix minutes : le minuteur fixe la fin, ce qui rend l'effort supportable. Si vous voulez continuer, relancez-le."),
      [("Combien de temps pour un œuf dur ?", "Comptez 9 à 10 minutes dans l'eau bouillante, puis passez l'œuf sous l'eau froide pour l'écaler plus facilement.")],
      "Minuteur 10 minutes en ligne : œuf dur, rangement, séance d'écriture. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 10 min", "timer 10 minutes", "minuteur 10 minutes méditation"]),
    D("12-minutes", "12", "12 minutes", "m", "12:00", "le test de Cooper, une cuisson de riz ou un temps de lecture.",
      "Douze minutes : le temps d'un test de Cooper en course à pied, d'une cuisson de riz ou d'un moment de lecture.",
      ["Passer le test de Cooper : courir la plus grande distance possible en 12 minutes.", "Cuire du riz basmati ou du boulgour.",
       "Lire ou réviser un chapitre sans interruption.", "Chronométrer un exposé ou une réunion éclair."],
      ("Test de Cooper", "Sur une piste ou une route balisée, lancez le minuteur en plein écran, posez le téléphone, et notez la distance parcourue à la sonnerie."),
      [("Qu'est-ce que le test de Cooper ?", "C'est un test d'endurance : on court pendant 12 minutes et on mesure la distance. Il sert à estimer sa condition physique.")],
      "Minuteur 12 minutes en ligne : test de Cooper, cuisson du riz, lecture. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 12 min", "test de Cooper minuteur"]),
    D("15-minutes", "15", "15 minutes", "m", "15:00", "une réunion courte, une pause café ou un quart d'heure de travail.",
      "Un quart d'heure : une réunion courte, une pause café ou une session de travail ciblée.",
      ["Tenir une réunion debout (stand-up) ou un point rapide.", "Prendre une vraie pause, sans écran.", "Travailler un quart d'heure sur une tâche que l'on repousse.",
       "Faire une courte séance de sport ou d'étirements."],
      ("Astuce", "Pour une pause longue après plusieurs cycles de travail, 15 minutes sont courantes : c'est d'ailleurs la pause finale du <a href=\"{seq:pomodoro}\">modèle Pomodoro</a>."),
      [("Comment limiter une réunion à 15 minutes ?", "Lancez le minuteur en plein écran au début et gardez-le visible de tous. Quand il sonne, concluez et notez les décisions.")],
      "Minuteur 15 minutes en ligne : réunion courte, pause, quart d'heure de travail. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 15 min", "timer 15 minutes", "minuteur quart d'heure"]),
    D("20-minutes", "20", "20 minutes", "m", "20:00", "une sieste courte, un exercice chronométré ou une séance de sport.",
      "Vingt minutes : une sieste courte, une séance de sport ou une session de lecture.",
      ["Faire une sieste courte (20 minutes sont souvent conseillées pour se reposer sans tomber dans un sommeil trop profond).", "Faire une séance de sport ou de yoga.",
       "Travailler sur un exercice chronométré.", "Laisser reposer une pâte ou une marinade."],
      ("Sieste", "Réglez le volume de la sonnerie dans le menu avant de vous allonger. Voir aussi la page <a href=\"/minuteur-sieste/\">minuteur sieste</a>."),
      [("Quelle est la durée idéale d'une sieste ?", "Une sieste de 15 à 20 minutes est souvent recommandée : assez longue pour récupérer, assez courte pour éviter l'état de grogue au réveil.")],
      "Minuteur 20 minutes en ligne : sieste, sport, lecture. Compte à rebours gratuit, plein écran.",
      tags=["minuteur sieste 20 minutes", "minuteur 20 min", "timer 20 minutes"]),
    D("25-minutes", "25", "25 minutes", "m", "25:00", "la durée d'un cycle de travail de la technique Pomodoro.",
      "Vingt-cinq minutes : un cycle de travail de la technique Pomodoro. Le minuteur est déjà réglé, il ne reste qu'à vous concentrer sur une seule chose.",
      ["Travailler sur une seule tâche, sans notifications, jusqu'à la sonnerie.", "Réviser ou lire par blocs courts et réguliers.", "Rédiger un texte en une session concentrée.",
       "Enchaîner des cycles de travail et de pause tout au long de la journée."],
      ("Technique Pomodoro", "Créée par Francesco Cirillo à la fin des années 1980, elle alterne 25 minutes de travail et 5 minutes de pause. Après quatre cycles, on prend une pause plus longue, de 15 à 30 minutes. Le <a href=\"{seq:pomodoro}\">modèle Pomodoro 25/5</a> du mode avancé enchaîne tout automatiquement. Voir aussi <a href=\"/minuteur-pomodoro/\">minuteur Pomodoro</a>."),
      [("Qu'est-ce que la technique Pomodoro ?", "C'est une méthode de travail qui découpe le temps en cycles de 25 minutes de concentration suivis de 5 minutes de pause."),
       ("Comment enchaîner travail et pause ?", "À la sonnerie, cliquez sur « 5 minutes » pour la pause, puis tapez <strong>25</strong> dans le champ et appuyez sur Entrée pour reprendre. Ou utilisez le mode avancé : tout s'enchaîne seul.")],
      "Minuteur 25 minutes en ligne, prêt à démarrer : la durée d'un cycle de travail de la technique Pomodoro. Gratuit, en plein écran.",
      tags=["minuteur pomodoro 25 minutes", "minuteur 25 min", "timer 25 minutes", "minuteur 25 5"]),
    D("30-minutes", "30", "30 minutes", "m", "30:00", "une demi-heure de sport, de lecture ou de travail.",
      "Trente minutes : une demi-heure de sport, de lecture, de révision ou de travail concentré.",
      ["Faire une séance de sport ou de marche rapide.", "Réviser un chapitre ou préparer un cours.", "Lire sans écran.", "Cuire un gratin, des pommes de terre ou un plat mijoté (selon la recette)."],
      ("Astuce", "Pour couper une demi-heure en deux blocs, utilisez le mode avancé : deux étapes de 15 minutes, ou une étape de travail et une de pause."),
      [("Comment recevoir un signal à mi-parcours ?", "Dans le mode avancé, réglez « Signal avant la fin d'une étape » : un signal discret prévient 10 secondes ou 1 minute avant la fin.")],
      "Minuteur 30 minutes en ligne : demi-heure de sport, de travail ou de lecture. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 30 min", "timer 30 minutes", "minuteur demi-heure"]),
    D("40-minutes", "40", "40 minutes", "m", "40:00", "une séance de travail profond, un cours court ou une cuisson au four.",
      "Quarante minutes : une longue session de travail, une courte leçon ou une cuisson au four.",
      ["Faire une session de travail en profondeur, sans interruption.", "Donner ou suivre une courte leçon.", "Cuire un gratin ou un gâteau au four (voir la recette).", "Faire une séance de sport complète."],
      ("Astuce", "Au-delà de 25 minutes, une pause régulière aide à garder l'attention. Si vous visez 40 minutes, prévoyez 5 à 10 minutes de pause ensuite."),
      [("Peut-on prévenir quelques minutes avant la fin ?", "Oui, avec le mode avancé et l'option « Signal avant la fin d'une étape » (10 secondes ou 1 minute avant).")],
      "Minuteur 40 minutes en ligne : session de travail, cuisson, séance de sport. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 40 min", "timer 40 minutes"]),
    D("45-minutes", "45", "45 minutes", "m", "45:00", "un bloc de travail, une séance de cours ou un examen blanc.",
      "Quarante-cinq minutes : une durée de cours courante, un bloc de travail concentré ou un examen blanc.",
      ["Passer un examen blanc ou un devoir en temps limité.", "Suivre ou donner un cours de 45 minutes.", "Faire un bloc de révision avant une pause.", "Faire une séance de sport."],
      ("Astuce", "Pour réviser par blocs, essayez le <a href=\"{seq:revision}\">modèle 45/15</a> : 45 minutes de travail, 15 minutes de pause, trois fois de suite."),
      [("Comment projeter le minuteur en classe ?", "Passez en plein écran avec le bouton du menu ou la touche <kbd>F</kbd> : l'écran n'affiche alors que le temps restant.")],
      "Minuteur 45 minutes en ligne : cours, examen blanc, bloc de travail. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 45 min", "timer 45 minutes", "minuteur examen 45 minutes"]),
    D("50-minutes", "50", "50 minutes", "m", "50:00", "un cours, une séance de travail ou un cycle Pomodoro long.",
      "Cinquante minutes : un cours, une séance de travail ou la version longue du Pomodoro (50 minutes de travail, 10 de pause).",
      ["Travailler en cycles longs de 50 minutes, suivis de 10 minutes de pause.", "Suivre ou donner un cours.", "Faire un entretien ou une séance d'une heure moins une pause.", "Se consacrer à un projet qui demande de rester concentré."],
      ("Pomodoro 50/10", "Le <a href=\"{seq:pomodoro50}\">modèle Pomodoro 50/10</a> du mode avancé enchaîne 50 minutes de travail et 10 minutes de pause, trois fois."),
      [("Pomodoro de 25 ou de 50 minutes ?", "Le cycle de 25 minutes convient pour se lancer ; 50 minutes conviennent mieux quand vous êtes déjà dans le sujet. Essayez les deux.")],
      "Minuteur 50 minutes en ligne : cours, travail en profondeur, Pomodoro 50/10. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 50 min", "pomodoro 50 10"]),
    D("1-heure", "60", "1 heure", "h", "1:00:00", "une réunion, une séance de travail ou une longue cuisson.",
      "Une heure : une réunion, une séance de travail, un cours ou une longue cuisson.",
      ["Tenir une réunion ou un atelier en temps limité.", "Faire une longue séance de travail ou de révision.", "Surveiller une cuisson longue (rôti, plat mijoté).", "Suivre un cours ou un entraînement complet."],
      ("Astuce", "Le temps s'affiche en heures, minutes et secondes (1:00:00). Pour 1 heure 30, tapez <strong>90</strong> dans le champ ; voir aussi le <a href=\"/minuteurs/90-minutes/\">minuteur 90 minutes</a>."),
      [("Faut-il taper 60 ou 1h ?", "Tapez <strong>60</strong> : le champ compte en minutes. Vous pouvez aussi cliquer sur le préréglage « 1 heure ».")],
      "Minuteur 1 heure en ligne (60 minutes) : réunion, travail, cuisson longue. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 60 minutes", "minuteur 1h", "timer 1 heure", "compte à rebours 60 minutes"], title="Minuteur 1 heure (60 minutes) en ligne : gratuit"),
    D("90-minutes", "90", "90 minutes", "h", "1:30:00", "1 h 30 : un film, un cycle de sommeil ou un match.",
      "Quatre-vingt-dix minutes, soit une heure et demie : un cycle de sommeil complet, un match, un film ou une longue session de travail.",
      ["Faire une sieste d'un cycle complet de sommeil (environ 90 minutes).", "Chronométrer deux mi-temps de 45 minutes.", "Travailler sur un projet en travail profond.", "Regarder un film ou suivre un long cours."],
      ("Astuce", "Pour couper 90 minutes en deux mi-temps, utilisez le mode avancé : deux étapes de 45 minutes."),
      [("Comment taper 1h30 dans le champ ?", "Tapez <strong>90</strong> : le champ est en minutes. Le temps s'affichera en 1:30:00.")],
      "Minuteur 90 minutes (1h30) en ligne : sieste, match, session de travail. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 1h30", "minuteur 1 h 30", "timer 90 minutes"], title="Minuteur 90 minutes (1h30) en ligne : gratuit"),
    D("9-minutes", "9", "9 minutes", "m", "09:00", "un report d'alarme, une cuisson courte ou un court exercice.",
      "Neuf minutes : la durée classique d'un report d'alarme, d'une cuisson courte ou d'un court exercice.",
      ["Se redonner neuf minutes avant de se lever, comme un report d'alarme.", "Cuire des pâtes fines ou un œuf mollet bien cuit.", "Faire un exercice, un gainage ou une série d'étirements.", "Tenir un tour de parole ou une courte présentation."],
      ("Astuce", "Pour une durée un peu plus longue ou plus courte, tapez simplement le nombre de minutes dans le champ : 9,30 donne 9 minutes 30."),
      [("Pourquoi 9 minutes ?", "C'est la durée de report des alarmes de nombreux réveils : un minuteur de 9 minutes reproduit ce petit délai avant de se lever.")],
      "Minuteur 9 minutes en ligne : report d'alarme, cuisson courte, exercice. Compte à rebours gratuit, plein écran, sans inscription.",
      tags=["minuteur 9 min", "timer 9 minutes", "report d'alarme minuteur"]),
    D("35-minutes", "35", "35 minutes", "m", "35:00", "un épisode de série, un cours court ou une séance d'exercice.",
      "Trente-cinq minutes : un épisode de série, un cours court ou une séance de travail un peu plus longue qu'un pomodoro.",
      ["Limiter un épisode de série ou un temps d'écran.", "Faire une séance de sport ou de yoga.", "Réviser un chapitre en un bloc.", "Cuire un gratin, un gâteau ou des légumes au four."],
      ("Astuce", "Passez en plein écran (touche F) et posez l'appareil à portée de vue : le temps reste lisible de loin."),
      [("Le minuteur sonne-t-il à la fin des 35 minutes ?", "Oui, une sonnerie retentit à la fin, à condition que le son de l'appareil soit activé et que la page reste ouverte.")],
      "Minuteur 35 minutes en ligne : séance de sport, épisode, révision, cuisson au four. Compte à rebours gratuit, plein écran, sans inscription.",
      tags=["minuteur 35 min", "timer 35 minutes"]),
    D("3-heures", "180", "3 heures", "h", "3:00:00", "un examen long, un film, un trajet ou une cuisson lente.",
      "Trois heures : un examen long, un film, un trajet ou une longue cuisson.",
      ["Surveiller une épreuve longue ou un concours.", "Regarder un film ou une série sans perdre la notion du temps.", "Cuire un rôti, un pot-au-feu ou un plat mijoté.", "Bloquer un long après-midi de travail ou de révision."],
      ("Astuce", "Pour une durée aussi longue, gardez l'appareil branché et la page ouverte. Un minuteur de 3 heures se règle aussi en tapant <strong>180</strong> dans le champ."),
      [("Le minuteur reste-t-il juste pendant trois heures ?", "Oui. Le temps est calculé à partir de l'heure de votre appareil, donc il ne dérive pas si le navigateur ralentit l'onglet. Évitez la mise en veille de l'ordinateur.")],
      "Minuteur 3 heures en ligne (180 minutes) : examen long, film, cuisson lente. Compte à rebours gratuit, plein écran, sans inscription.",
      tags=["minuteur 180 minutes", "minuteur 3h", "timer 3 heures"], title="Minuteur 3 heures (180 minutes) en ligne gratuit"),
    D("2-heures", "120", "2 heures", "h", "2:00:00", "un examen, un long travail ou une cuisson lente.",
      "Deux heures : un examen, un devoir surveillé, une longue session de travail ou une cuisson lente.",
      ["Surveiller un examen ou un devoir surveillé de deux heures.", "Faire une longue session de travail ou de création.", "Cuire un plat mijoté ou un rôti à basse température.", "Suivre le temps d'un trajet, d'une réunion ou d'un atelier."],
      ("Astuce", "Pour un examen, passez en plein écran et projetez le minuteur : les candidats voient le temps restant sans demander. Voir la page <a href=\"/minuteur-examen/\">minuteur examen</a>."),
      [("Le minuteur reste-t-il juste pendant deux heures ?", "Oui. Le temps est calculé à partir de l'heure de votre appareil : il ne dérive pas si le navigateur ralentit un onglet. Gardez la page ouverte et l'appareil branché.")],
      "Minuteur 2 heures en ligne (120 minutes) : examen, long travail, cuisson lente. Compte à rebours gratuit, plein écran.",
      tags=["minuteur 120 minutes", "minuteur 2h", "timer 2 heures"], title="Minuteur 2 heures (120 minutes) en ligne : gratuit"),
]


def U(slug, short, title, desc, h1, content, faq, tags, blurb, attrs="", app=False):
    return dict(slug=slug, short=short, title=title, desc=desc, h1=h1, content=content, faq=faq, tags=tags,
                blurb=blurb, attrs=attrs, app=app)


USAGES = [
    U("chronometre", "Chronomètre en ligne",
      "Chronomètre en ligne gratuit : tours, plein écran, centièmes",
      "Chronomètre en ligne gratuit : départ, pause, tours intermédiaires, plein écran et centièmes de seconde. Rien à installer.",
      "Chronomètre en ligne gratuit",
      """    <p>Ce chronomètre en ligne compte le temps écoulé : appuyez sur Démarrer, puis sur Pause ou sur la barre d'espace. Il affiche les centièmes de seconde, garde les <strong>tours</strong> et passe en plein écran. Gratuit, sans compte.</p>

    <h2>Comment utiliser le chronomètre</h2>
    <ol>
      <li>Cliquez sur <strong>Démarrer</strong> (ou appuyez sur la barre d'espace).</li>
      <li>Appuyez sur <kbd>L</kbd> ou sur « Tour » pour noter un temps intermédiaire sans arrêter le chronomètre.</li>
      <li>Cliquez sur <strong>Pause</strong> pour arrêter, puis sur <strong>Réinitialiser</strong> (ou <kbd>R</kbd>) pour tout remettre à zéro.</li>
    </ol>

    <h2>Fonctions du chronomètre</h2>
    <ul>
      <li><strong>Tours intermédiaires</strong> : idéal pour la course à pied, la natation ou une série d'exercices.</li>
      <li><strong>Centièmes de seconde</strong> pour les temps courts.</li>
      <li><strong>Plein écran</strong> (touche <kbd>F</kbd>) : lisible de loin, pour un entraînement ou une démonstration.</li>
      <li><strong>Plusieurs styles</strong> : anneau, traits, chiffres ou horloge à aiguilles, et des fonds personnalisables.</li>
      <li><strong>Fenêtre flottante</strong> pour garder le chronomètre au-dessus des autres applications.</li>
    </ul>

    <h2>Pour quels usages ?</h2>
    <ul>
      <li>Chronométrer une course, un tour de piste ou un exercice de sport.</li>
      <li>Mesurer le temps d'une tâche pour mieux estimer la prochaine.</li>
      <li>Chronométrer un exposé, un oral ou une prise de parole.</li>
      <li>Cuisiner, expérimenter en laboratoire, jouer.</li>
    </ul>
    <p>Besoin d'un compte à rebours plutôt ? Utilisez le <a href="/">minuteur en ligne</a>.</p>""",
      [("Le chronomètre reste-t-il exact si je change d'onglet ?", "Oui. Le temps est calculé à partir de l'heure de votre appareil, il ne prend pas de retard quand le navigateur ralentit un onglet."),
       ("Comment noter un tour ?", "Appuyez sur la touche <kbd>L</kbd> pendant que le chronomètre tourne. Le tour est ajouté à la liste sans interrompre le temps."),
       ("Peut-on utiliser le chronomètre en plein écran ?", "Oui : le bouton en haut à droite ou la touche <kbd>F</kbd> affiche le chronomètre seul, en grand.")],
      ["chronomètre en ligne", "chronomètre gratuit", "chronomètre avec tours", "chronomètre plein écran", "chronomètre au centième",
       "chrono en ligne", "stopwatch en ligne"],
      "un chronomètre avec tours, centièmes et plein écran.", attrs='data-start="chrono"', app=True),
    U("minuteur-pomodoro", "Minuteur Pomodoro",
      "Minuteur Pomodoro en ligne gratuit : 25 minutes de travail, 5 de pause",
      "Minuteur Pomodoro en ligne : 25 minutes de travail, 5 minutes de pause, enchaînées automatiquement. Gratuit, sans inscription, sans téléchargement.",
      "Minuteur Pomodoro en ligne",
      """    <p>La technique Pomodoro alterne des cycles de travail de 25 minutes et des pauses de 5 minutes. Ce minuteur est réglé sur 25 minutes, et le mode avancé enchaîne seul les cycles et les pauses.</p>
    <div class="cta-row">
      <a class="cta" href="{seq:pomodoro}">Lancer Pomodoro 25/5 (4 cycles)</a>
      <a class="cta" href="{seq:pomodoro50}">Pomodoro 50/10</a>
    </div>

    <h2>Comment pratiquer la technique Pomodoro</h2>
    <ol>
      <li>Choisissez <strong>une</strong> tâche à avancer.</li>
      <li>Lancez 25 minutes de travail, sans notifications.</li>
      <li>À la sonnerie, faites 5 minutes de pause : levez-vous, buvez, regardez au loin.</li>
      <li>Après quatre cycles, prenez une pause plus longue, de 15 à 30 minutes.</li>
    </ol>

    <p>Envie de travailler à deux ou entre amis, à distance ? Voyez le <a href="/minuteur-partage/">minuteur partagé en direct</a> : un lien, et tout le monde voit le même pomodoro.</p>

    <h2>Les réglages qui aident</h2>
    <ul>
      <li><strong>Mode avancé</strong> : le modèle « Pomodoro 25/5 » est prêt, et vous pouvez le modifier (par exemple 30/5 ou 50/10).</li>
      <li><strong>Mon suivi</strong> : chaque cycle terminé est noté dans votre navigateur, avec un récapitulatif sur l'année.</li>
      <li><strong>Fonds esthétiques</strong> : un décor calme (<a href="/minuteur-aesthetic/">voir les styles</a>) rend la session plus agréable.</li>
      <li><strong>Plein écran</strong> ou <strong>fenêtre flottante</strong> pour garder le temps sous les yeux.</li>
    </ul>

    <h2>D'où vient le nom ?</h2>
    <p>« Pomodoro » signifie tomate en italien : Francesco Cirillo utilisait un minuteur de cuisine en forme de tomate lorsqu'il a mis au point la méthode, à la fin des années 1980.</p>""",
      [("Combien de temps dure un Pomodoro ?", "25 minutes de travail, suivies de 5 minutes de pause. Après quatre cycles, une pause plus longue de 15 à 30 minutes."),
       ("Peut-on changer la durée ?", "Oui. Le mode avancé permet d'adapter les durées (par exemple 50 minutes de travail et 10 de pause) et le nombre de cycles."),
       ("Y a-t-il un son à la fin de chaque cycle ?", "Oui, une sonnerie douce ou une cloche selon l'étape. Vous pouvez régler le volume dans le mode avancé.")],
      ["minuteur pomodoro", "pomodoro en ligne", "minuteur pomodoro 25 5", "technique pomodoro minuteur", "pomodoro timer", "minuteur pomodoro gratuit", "pomodoro étudiant"],
      "25 minutes de travail, 5 de pause, enchaînées automatiquement.", attrs='data-default-min="25"'),
    U("minuteur-revision", "Minuteur révisions",
      "Minuteur pour réviser : blocs de travail et pauses, en ligne",
      "Minuteur de révision en ligne : blocs de travail 25/5 ou 45/15, pauses automatiques, suivi du temps. Gratuit, sans inscription, sans téléchargement.",
      "Minuteur pour réviser et étudier",
      """    <p>Réviser par blocs de temps rend le travail plus facile à lancer et à terminer. Ce minuteur est réglé sur 45 minutes ; le mode avancé enchaîne travail et pauses sans que vous ayez à y penser.</p>
    <div class="cta-row">
      <a class="cta" href="{seq:revision}">Révision 45/15 (3 blocs)</a>
      <a class="cta" href="{seq:pomodoro}">Pomodoro 25/5</a>
      <a class="cta" href="{seq:pomodoro50}">Pomodoro 50/10</a>
    </div>

    <h2>Une méthode simple pour réviser</h2>
    <ol>
      <li>Notez ce que vous voulez finir pendant la session (un chapitre, vingt exercices).</li>
      <li>Lancez un bloc de 25 à 50 minutes, sans téléphone.</li>
      <li>À la sonnerie, faites une vraie pause : marcher, boire, s'étirer.</li>
      <li>Reprenez, et gardez le dernier bloc pour vous tester sans le cours.</li>
    </ol>

    <h2>Ce qui aide à tenir</h2>
    <ul>
      <li><strong>Mon suivi</strong> garde le temps de travail de chaque jour et le cumule sur l'année.</li>
      <li><strong>Fond « Cahier » ou « Bibliothèque »</strong> pour un décor d'étude calme.</li>
      <li><strong>Fenêtre flottante</strong> : le minuteur reste visible au-dessus de votre document.</li>
      <li><strong>Mode « Poser mon téléphone »</strong> : utilisez le téléphone comme minuteur de bureau, sans notifications.</li>
    </ul>""",
      [("Quelle durée choisir pour réviser ?", "Beaucoup d'étudiants commencent par 25 minutes, puis passent à 45 ou 50 minutes quand ils se concentrent plus facilement."),
       ("Faut-il vraiment faire des pauses ?", "Oui : de courtes pauses régulières aident à garder l'attention. Une pause sans écran est la plus reposante.")],
      ["minuteur révision", "minuteur pour étudier", "minuteur étudiant", "minuteur travail", "study timer", "minuteur révisions bac", "timer étude"],
      "des blocs de travail et des pauses enchaînés pour étudier.", attrs='data-default-min="45"'),
    U("minuteur-cuisine", "Minuteur cuisine",
      "Minuteur de cuisine en ligne : temps de cuisson et compte à rebours",
      "Minuteur de cuisine en ligne gratuit : temps de cuisson des pâtes, du riz, des œufs, du thé… avec compte à rebours plein écran, lisible de loin.",
      "Minuteur de cuisine en ligne",
      """    <p>Un minuteur de cuisine sur écran : tapez le temps, lancez-le, et suivez-le depuis l'autre bout de la pièce grâce au plein écran. La sonnerie retentit à la fin de la cuisson.</p>

    <h2>Temps de cuisson courants</h2>
    <p>Ces durées sont des repères moyens, à vérifier sur l'emballage ou la recette.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Aliment</th><th>Durée moyenne</th></tr></thead>
      <tbody>
        <tr><td>Œuf à la coque</td><td><a href="/minuteurs/3-minutes/">3 minutes</a></td></tr>
        <tr><td>Œuf mollet</td><td><a href="/minuteurs/6-minutes/">6 minutes</a></td></tr>
        <tr><td>Œuf dur</td><td><a href="/minuteurs/10-minutes/">9 à 10 minutes</a></td></tr>
        <tr><td>Pâtes</td><td><a href="/minuteurs/8-minutes/">8 à 12 minutes</a></td></tr>
        <tr><td>Riz blanc ou basmati</td><td><a href="/minuteurs/10-minutes/">10 à 12 minutes</a></td></tr>
        <tr><td>Quinoa, boulgour</td><td><a href="/minuteurs/12-minutes/">10 à 15 minutes</a></td></tr>
        <tr><td>Lentilles vertes</td><td><a href="/minuteurs/20-minutes/">20 à 25 minutes</a></td></tr>
        <tr><td>Pommes de terre à l'eau</td><td><a href="/minuteurs/20-minutes/">15 à 25 minutes</a></td></tr>
        <tr><td>Riz complet</td><td><a href="/minuteurs/30-minutes/">25 à 30 minutes</a></td></tr>
        <tr><td>Gratin</td><td><a href="/minuteurs/40-minutes/">30 à 45 minutes</a></td></tr>
      </tbody>
    </table></div>

    <h2>Pour bien cuisiner avec le minuteur</h2>
    <ul>
      <li>Lancez le minuteur quand l'eau <strong>bout</strong>, pas quand vous mettez la casserole sur le feu.</li>
      <li>Réglez des étapes avec le <strong>mode avancé</strong> : par exemple 8 minutes de cuisson puis 2 minutes de repos.</li>
      <li>Laissez le plein écran ouvert sur une tablette ou un téléphone posé près des plaques.</li>
      <li>Réglez le volume de la sonnerie dans le menu pour l'entendre depuis une autre pièce.</li>
    </ul>""",
      [("Comment savoir quand lancer le minuteur ?", "Pour l'eau bouillante (pâtes, œufs, riz), lancez-le au moment où l'eau bout de nouveau après l'ajout de l'aliment."),
       ("Puis-je mettre plusieurs minuteurs en même temps ?", "Pas dans la même fenêtre. Pour des étapes à la suite, utilisez le mode avancé ; pour deux cuissons en parallèle, ouvrez le minuteur dans un second onglet ou un second appareil.")],
      ["minuteur cuisine", "minuteur cuisson", "minuteur de cuisine en ligne", "temps de cuisson pâtes", "temps de cuisson riz", "timer cuisine", "minuteur four", "minuteur gâteau"],
      "des temps de cuisson courants et un compte à rebours lisible de loin.", attrs='data-default-min="10"'),
    U("minuteur-oeuf", "Minuteur œuf",
      "Minuteur œuf : coque, mollet, dur. Temps de cuisson en ligne",
      "Minuteur pour cuire les œufs : 3 minutes à la coque, 6 minutes mollet, 9 à 10 minutes dur. Compte à rebours gratuit, plein écran.",
      "Minuteur pour cuire un œuf",
      """    <p>Le temps de cuisson d'un œuf fait toute la différence. Lancez le minuteur quand l'eau <strong>bout</strong>, plongez l'œuf, puis refroidissez-le à la sonnerie.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Cuisson</th><th>Temps (eau bouillante)</th><th>Minuteur</th></tr></thead>
      <tbody>
        <tr><td>À la coque</td><td>3 minutes</td><td><a href="/minuteurs/3-minutes/">Minuteur 3 minutes</a></td></tr>
        <tr><td>Mollet</td><td>6 minutes</td><td><a href="/minuteurs/6-minutes/">Minuteur 6 minutes</a></td></tr>
        <tr><td>Mollet ferme</td><td>7 à 8 minutes</td><td><a href="/minuteurs/7-minutes/">Minuteur 7 minutes</a></td></tr>
        <tr><td>Dur</td><td>9 à 10 minutes</td><td><a href="/minuteurs/10-minutes/">Minuteur 10 minutes</a></td></tr>
      </tbody>
    </table></div>
    <p>Ces temps valent pour un œuf de taille moyenne sorti du réfrigérateur. Pour un œuf plus gros, ajoutez environ 30 secondes ; s'il est à température ambiante, retirez-en autant.</p>

    <h2>Conseils</h2>
    <ul>
      <li>Plongez l'œuf délicatement avec une cuillère pour qu'il ne se fissure pas.</li>
      <li>Après la cuisson, passez-le sous l'eau froide pour arrêter la cuisson et faciliter l'écalage.</li>
      <li>Un œuf très frais s'écale plus difficilement : gardez-en quelques jours d'avance pour les œufs durs.</li>
    </ul>""",
      [("Combien de temps pour un œuf à la coque ?", "Environ 3 minutes dans l'eau bouillante."),
       ("Combien de temps pour un œuf dur ?", "9 à 10 minutes dans l'eau bouillante, puis eau froide.")],
      ["minuteur oeuf", "minuteur œuf coque", "minuteur oeuf mollet", "minuteur oeuf dur", "temps cuisson oeuf", "timer oeuf", "combien de temps cuire un oeuf"],
      "coque 3 minutes, mollet 6 minutes, dur 9 à 10 minutes.", attrs='data-default-min="6"'),
    U("minuteur-the", "Minuteur thé",
      "Minuteur thé et infusion : temps d'infusion en ligne",
      "Minuteur pour le thé et les tisanes : temps d'infusion du thé vert, noir, blanc, oolong et rooibos. Compte à rebours gratuit, en plein écran.",
      "Minuteur thé et infusion",
      """    <p>Un thé infusé trop longtemps devient amer. Lancez le minuteur dès que l'eau touche les feuilles, et retirez-les à la sonnerie.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Boisson</th><th>Température</th><th>Infusion</th></tr></thead>
      <tbody>
        <tr><td>Thé vert</td><td>70 à 80 °C</td><td><a href="/minuteurs/3-minutes/">2 à 3 minutes</a></td></tr>
        <tr><td>Thé blanc</td><td>75 à 85 °C</td><td><a href="/minuteurs/4-minutes/">3 à 5 minutes</a></td></tr>
        <tr><td>Thé noir</td><td>90 à 100 °C</td><td><a href="/minuteurs/4-minutes/">3 à 5 minutes</a></td></tr>
        <tr><td>Oolong</td><td>85 à 95 °C</td><td><a href="/minuteurs/5-minutes/">3 à 5 minutes</a></td></tr>
        <tr><td>Rooibos</td><td>100 °C</td><td><a href="/minuteurs/6-minutes/">5 à 7 minutes</a></td></tr>
        <tr><td>Tisane</td><td>100 °C</td><td><a href="/minuteurs/8-minutes/">5 à 10 minutes</a></td></tr>
      </tbody>
    </table></div>
    <p>Ce sont des repères courants : suivez en priorité les indications de votre thé.</p>
    <h2>Conseils</h2>
    <ul>
      <li>Pour le thé vert, laissez l'eau refroidir quelques minutes après l'ébullition.</li>
      <li>Choisissez le fond « Matcha » ou « Aurore » pour un décor apaisant (<a href="/minuteur-aesthetic/">voir les styles</a>).</li>
      <li>Réglez la sonnerie sur « Douce » pour ne pas vous faire sursauter.</li>
    </ul>""",
      [("Combien de temps laisser infuser un thé vert ?", "Généralement 2 à 3 minutes dans une eau à 70-80 °C."),
       ("Peut-on laisser infuser plus longtemps ?", "Oui pour les tisanes, mais le thé devient vite amer s'il infuse trop longtemps.")],
      ["minuteur thé", "minuteur infusion", "temps d'infusion thé vert", "temps d'infusion thé noir", "timer thé", "minuteur tisane"],
      "temps d'infusion du thé et des tisanes.", attrs='data-default-min="3"'),
    U("minuteur-brossage-dents", "Minuteur brossage de dents",
      "Minuteur brossage de dents : 2 minutes, 30 secondes par zone",
      "Minuteur pour se brosser les dents pendant 2 minutes : 30 secondes par zone, avec bips. Gratuit, plein écran, idéal pour les enfants.",
      "Minuteur brossage de dents (2 minutes)",
      """    <p>Les dentistes conseillent généralement de se brosser les dents <strong>deux minutes</strong>, matin et soir. Ce minuteur est réglé sur 2 minutes ; le modèle « par zone » vous guide toutes les 30 secondes.</p>
    <div class="cta-row">
      <a class="cta" href="{seq:brossage}">Brossage par zone (4 × 30 secondes)</a>
    </div>

    <h2>Brossage par zone</h2>
    <ol>
      <li>Haut gauche : 30 secondes.</li>
      <li>Haut droite : 30 secondes.</li>
      <li>Bas gauche : 30 secondes.</li>
      <li>Bas droite : 30 secondes.</li>
    </ol>
    <p>À chaque zone, un bip prévient du changement. Brossez doucement, sur les dents et le long des gencives.</p>

    <h2>Pour les enfants</h2>
    <ul>
      <li>Choisissez un fond amusant (<a href="/minuteur-aesthetic/">Nuage rose, Soleil pastel</a>) pour rendre le moment agréable.</li>
      <li>Placez le téléphone ou la tablette près du lavabo, en plein écran.</li>
      <li>Voir aussi le <a href="/minuteur-enfant/">minuteur pour enfants</a>.</li>
    </ul>
    <p>Pour toute question de santé bucco-dentaire, demandez conseil à votre dentiste.</p>""",
      [("Combien de temps faut-il se brosser les dents ?", "En général, 2 minutes, deux fois par jour, avec une brosse douce et un dentifrice fluoré."),
       ("Comment répartir les deux minutes ?", "En quatre zones de 30 secondes : haut gauche, haut droite, bas gauche, bas droite.")],
      ["minuteur brossage dents", "minuteur dents 2 minutes", "timer brossage dents enfant", "minuteur brosse à dents"],
      "2 minutes, ou 4 zones de 30 secondes, avec bips.", attrs='data-default-min="2"'),
    U("minuteur-examen", "Minuteur examen",
      "Minuteur pour examen et devoir surveillé : plein écran en ligne",
      "Minuteur d'examen en ligne : affichez le temps restant en grand pour un devoir surveillé, un contrôle ou un oral. Gratuit, sans inscription.",
      "Minuteur pour examen et devoir surveillé",
      """    <p>Pour un contrôle, un devoir surveillé ou un oral, un grand minuteur à l'écran évite les questions « il reste combien de temps ? ». Réglez la durée, projetez la page en plein écran, et lancez.</p>

    <h2>Durées courantes</h2>
    <p class="durees">
      <a href="/minuteurs/30-minutes/">30 minutes</a>
      <a href="/minuteurs/45-minutes/">45 minutes</a>
      <a href="/minuteurs/1-heure/">1 heure</a>
      <a href="/minuteurs/90-minutes/">1 h 30</a>
      <a href="/minuteurs/2-heures/">2 heures</a>
    </p>
    <p>Pour 3 ou 4 heures, tapez <strong>180</strong> ou <strong>240</strong> dans le champ du minuteur.</p>

    <h2>Conseils en salle</h2>
    <ul>
      <li>Passez en <strong>plein écran</strong> (touche <kbd>F</kbd>) : le temps est lisible du fond de la salle.</li>
      <li>Utilisez le <strong>mode avancé</strong> avec « Signal avant la fin » pour prévenir 10 secondes ou 1 minute avant la fin.</li>
      <li>Choisissez un fond clair et sobre pour ne pas distraire les élèves.</li>
      <li>Gardez l'appareil branché et la page ouverte pendant tout l'examen.</li>
    </ul>
    <p>Le minuteur est calculé à partir de l'heure de l'appareil : il reste juste même si le navigateur ralentit l'onglet.</p>""",
      [("Peut-on cacher les secondes ?", "Le minuteur affiche minutes et secondes. Pour une longue durée, le temps s'affiche en heures, minutes et secondes."),
       ("Que se passe-t-il si l'ordinateur se met en veille ?", "Désactivez la mise en veille pendant l'examen et gardez la page ouverte, pour que la sonnerie retentisse à l'heure.")],
      ["minuteur examen", "minuteur devoir surveillé", "minuteur contrôle", "minuteur oral", "minuteur concours", "minuteur épreuve", "minuteur bac"],
      "un grand compte à rebours en plein écran pour un devoir surveillé.", attrs='data-default-min="60"'),
    U("minuteur-partage", "Minuteur partagé en direct",
      "Minuteur partagé en direct : travailler ensemble à distance",
      "Minuteur partagé en direct : envoyez un lien, chacun voit le même minuteur. Pour travailler à deux, entre amis ou à distance. Gratuit, sans inscription.",
      "Minuteur partagé en direct",
      """    <p>Un seul minuteur, plusieurs écrans. Vous démarrez le minuteur, vous envoyez un lien, et chaque personne qui l'ouvre voit <strong>le même temps, en direct</strong> : pour travailler à deux, réviser entre amis, ou garder le même rythme en équipe à distance. Pas de compte, rien à installer.</p>

    <h2>Comment partager un minuteur en direct</h2>
    <ol>
      <li><strong>Réglez le minuteur</strong> sur cette page : 25 minutes pour un pomodoro, 50 pour une séance de révision, ou la durée de votre choix.</li>
      <li>Cliquez sur le bouton <strong>Partager</strong> en haut à droite, à côté du plein écran. Le lien est copié automatiquement.</li>
      <li><strong>Envoyez le lien</strong> par message, e-mail ou dans la conversation de votre appel vidéo.</li>
      <li>Lancez le minuteur : tout le monde le voit démarrer, passer en pause et se terminer <strong>en même temps</strong>.</li>
    </ol>
    <p>Un petit indicateur en haut de l'écran vous montre <strong>combien de personnes sont connectées</strong>. Il détaille ce que fait chacun : qui <strong>regarde le minuteur</strong>, qui a <strong>quitté la page</strong> (écran de téléphone éteint ou autre application, le navigateur ne peut pas les distinguer), qui regarde un autre onglet, et qui a <strong>posé son téléphone</strong> ou l'a allumé sur le minuteur. Cochez « Montrer aux participants » pour que tout le monde voie ces chiffres. Pour arrêter le partage, cliquez sur « Arrêter » à côté.</p>

    <h2>Ce que voient les personnes qui reçoivent le lien</h2>
    <ul>
      <li>Le minuteur de l'organisateur, en grand, qui se met à jour tout seul.</li>
      <li>Aucun bouton : <strong>elles regardent, mais ne peuvent rien modifier</strong>. Vous gardez la main.</li>
      <li>Sur ordinateur, un bouton <strong>Poser mon téléphone</strong> permet de lier son téléphone : l'organisateur voit qu'il est posé.</li>
      <li>Aucune inscription, aucune application : le lien s'ouvre dans le navigateur, sur ordinateur, tablette ou téléphone.</li>
    </ul>

    <h2>Idées pour travailler ensemble à distance</h2>
    <ul>
      <li><strong>Travailler en couple</strong> : chacun de son côté ou chacun dans une pièce, avec le même rythme de travail et de pause.</li>
      <li><strong>Réviser entre amis</strong> : lancez un pomodoro, travaillez en silence pendant l'appel, puis faites la pause ensemble.</li>
      <li><strong>Séance de concentration à plusieurs</strong> (le « body doubling ») : travailler en même temps que quelqu'un d'autre aide à se mettre au travail et à y rester.</li>
      <li><strong>Équipe en télétravail</strong> : un bloc de concentration commun, sans réunion, puis une pause.</li>
      <li><strong>Cours, atelier, jeu</strong> : le même compte à rebours pour tous les participants, sans se passer l'écran.</li>
    </ul>
    <p>Pour un rythme complet travail / pause, voyez aussi le <a href="/minuteur-pomodoro/">minuteur Pomodoro</a>, ou le <a href="/chronometre/">chronomètre</a>, qui se partage de la même façon.</p>

    <h2>Bon à savoir</h2>
    <ul>
      <li>Le partage dure tant que <strong>la page de l'organisateur reste ouverte</strong>. Si vous la fermez, le partage s'arrête.</li>
      <li>Le lien contient un code aléatoire : <strong>toute personne qui l'a peut regarder</strong>. Ne le publiez pas si vous voulez le garder privé.</li>
      <li>Si une personne arrive en retard, elle voit directement l'état actuel du minuteur.</li>
      <li>Si vous <strong>actualisez</strong> votre page, le partage reprend tout seul avec le même lien, et le minuteur retrouve son état. Cela marche dans le même onglet : si vous le fermez, relancez le partage.</li>
      <li>Un compte à rebours jusqu'à une date (Noël, un examen, un voyage) se partage aussi : le lien contient la date et le nom.</li>
    </ul>""",
      [("Comment avoir un minuteur partagé avec un ami ?", "Réglez la durée, cliquez sur le bouton Partager en haut à droite, puis envoyez le lien copié. Votre ami voit le même minuteur, en direct, sans compte."),
       ("Les autres personnes peuvent-elles modifier le minuteur ?", "Non. Elles voient le minuteur en lecture seule : seul l'organisateur peut le démarrer, le mettre en pause ou le régler."),
       ("Faut-il créer un compte ou installer une application ?", "Non. Le minuteur partagé est gratuit et fonctionne dans le navigateur : il suffit d'ouvrir le lien."),
       ("Combien de personnes peuvent regarder en même temps ?", "Le site ne fixe pas de limite précise. L'organisateur voit en direct le nombre de personnes connectées."),
       ("Peut-on partager un chronomètre ou un compte à rebours ?", "Oui. Le chronomètre se partage en direct de la même façon, et un compte à rebours se partage avec un lien qui contient la date et le nom.")],
      ["minuteur partagé", "minuteur en direct", "minuteur synchronisé", "minuteur à plusieurs", "pomodoro à deux", "pomodoro en groupe", "travailler en couple", "travailler entre amis", "travailler à distance ensemble", "body doubling", "étudier ensemble à distance", "minuteur télétravail", "minuteur en ligne gratuit sans inscription", "partager un minuteur"],
      "un lien, et chacun voit le même minuteur en direct.", attrs='data-default-min="25"'),
    U("minuteur-jeux", "Minuteur jeux",
      "Minuteur jeux de société et débats : compte à rebours gratuit",
      "Minuteur en ligne pour jeux de société, quiz, débats et soirées entre amis : un compte à rebours bien visible. Gratuit, sans inscription.",
      "Minuteur pour jeux de société et débats",
      """    <p>Pour un jeu de société, un quiz ou un débat, un minuteur bien visible évite les discussions sur le temps qui reste. Réglez la durée, mettez la page en plein écran sur la télé ou la tablette posée au milieu de la table, et lancez.</p>

    <h2>Durées courantes</h2>
    <p class="durees">
      <a href="/minuteurs/30-secondes/">30 secondes</a>
      <a href="/minuteurs/1-minute/">1 minute</a>
      <a href="/minuteurs/2-minutes/">2 minutes</a>
      <a href="/minuteurs/3-minutes/">3 minutes</a>
      <a href="/minuteurs/5-minutes/">5 minutes</a>
    </p>

    <h2>Idées d'usage</h2>
    <ul>
      <li><strong>Jeux de dessin ou de mime</strong> : 1 minute par tour.</li>
      <li><strong>Quiz et blind test</strong> : 20 à 30 secondes par question.</li>
      <li><strong>Débat ou prise de parole</strong> : 2 à 3 minutes par intervenant.</li>
      <li><strong>Jeux d'ambiance et défis</strong> : 30 secondes à 2 minutes.</li>
      <li><strong>Sabliers à remplacer</strong> : un décompte lisible depuis tout le salon.</li>
    </ul>
    <p>Appuyez sur la <kbd>barre d'espace</kbd> pour lancer ou arrêter sans toucher la souris. Pour un joueur à distance, le <a href="/minuteur-partage/">minuteur partagé en direct</a> affiche le même temps sur son écran.</p>""",
      [("Quel minuteur pour un jeu de société ?", "Un compte à rebours de 30 secondes à 3 minutes, en plein écran, avec une sonnerie à la fin. Cette page s'ouvre sans compte ni installation."),
       ("Peut-on jouer à distance avec le même minuteur ?", "Oui : le minuteur partagé en direct envoie un lien, et chaque joueur voit le même temps sur son écran.")],
      ["minuteur jeux de société", "minuteur jeu", "minuteur quiz", "minuteur débat", "minuteur soirée", "minuteur blind test", "timer jeu"],
      "un compte à rebours bien visible pour les jeux, quiz et débats.", attrs='data-default-min="1"'),
    U("minuteur-reunion", "Minuteur réunion",
      "Minuteur pour réunion et prise de parole : gratuit, en plein écran",
      "Minuteur de réunion en ligne : tours de parole, stand-up de 15 minutes, présentation. Compte à rebours en plein écran, gratuit, sans inscription.",
      "Minuteur pour réunion et prise de parole",
      """    <p>Une réunion qui déborde, c'est du temps perdu pour tout le monde. Un minuteur affiché à l'écran garde le groupe sur son rythme : point rapide, tour de parole, présentation ou atelier.</p>

    <h2>Durées courantes</h2>
    <p class="durees">
      <a href="/minuteurs/2-minutes/">2 minutes</a>
      <a href="/minuteurs/5-minutes/">5 minutes</a>
      <a href="/minuteurs/10-minutes/">10 minutes</a>
      <a href="/minuteurs/15-minutes/">15 minutes</a>
      <a href="/minuteurs/30-minutes/">30 minutes</a>
    </p>

    <h2>Idées d'usage</h2>
    <ul>
      <li><strong>Stand-up quotidien</strong> : 15 minutes maximum, debout.</li>
      <li><strong>Tour de parole</strong> : 1 à 2 minutes par personne.</li>
      <li><strong>Présentation</strong> : voir aussi le <a href="/chronometre/">chronomètre</a> pour savoir combien de temps vous avez pris.</li>
      <li><strong>Brainstorming</strong> : 5 à 10 minutes d'idées, sans filtre, puis tri.</li>
      <li><strong>Réunion à distance</strong> : partagez le <a href="/minuteur-partage/">minuteur en direct</a> dans la conversation, chacun voit le même temps.</li>
    </ul>
    <p>En plein écran (touche <kbd>F</kbd>), le temps restant est lisible de loin, y compris en salle de réunion.</p>""",
      [("Quel minuteur pour une réunion à distance ?", "Utilisez le minuteur partagé en direct : vous envoyez un lien dans la visio, et tous les participants voient le même compte à rebours."),
       ("Comment limiter les tours de parole ?", "Réglez une durée courte, par exemple 2 minutes, et relancez le minuteur à chaque personne avec la barre d'espace.")],
      ["minuteur réunion", "minuteur prise de parole", "minuteur présentation", "minuteur stand-up", "minuteur brainstorming", "minuteur visio", "timer réunion"],
      "tours de parole, stand-up et présentations.", attrs='data-default-min="15"'),
    U("minuteur-pates", "Minuteur pâtes",
      "Minuteur pâtes en ligne : cuisson al dente, de 8 à 12 minutes",
      "Minuteur de cuisson des pâtes en ligne : 8 à 12 minutes selon la forme, avec sonnerie. Gratuit, sans inscription, sans téléchargement.",
      "Minuteur pâtes",
      """    <p>Les pâtes passent vite de « al dente » à « trop cuites ». Lancez le minuteur dès que l'eau bout et que les pâtes sont dans la casserole.</p>

    <h2>Temps de cuisson indicatifs</h2>
    <ul>
      <li><a href="/minuteurs/8-minutes/">8 minutes</a> : spaghetti, tagliatelles fines, penne (selon la marque).</li>
      <li><a href="/minuteurs/10-minutes/">10 minutes</a> : la plupart des pâtes courtes (fusilli, farfalle).</li>
      <li><a href="/minuteurs/12-minutes/">12 minutes</a> : pâtes complètes, grosses pâtes.</li>
    </ul>
    <p>Fiez-vous d'abord au temps indiqué sur l'emballage, et goûtez une minute avant la fin.</p>

    <h2>Conseils</h2>
    <ul>
      <li>Salez l'eau bouillante, et ne couvrez pas pour éviter les débordements.</li>
      <li>Réglez le minuteur sur une minute de moins que la cuisson indiquée pour goûter.</li>
      <li>Gardez le son activé : la sonnerie retentit même si vous êtes dans une autre pièce, tant que la page reste ouverte.</li>
    </ul>
    <p>Pour d'autres cuissons, voir le <a href="/minuteur-cuisine/">minuteur cuisine</a> et le <a href="/minuteur-oeuf/">minuteur œuf</a>.</p>""",
      [("Combien de temps cuisent les pâtes ?", "En général entre 8 et 12 minutes dans l'eau bouillante, selon la forme et la marque. Suivez le temps de l'emballage et goûtez une minute avant."),
       ("Quand lancer le minuteur ?", "Quand l'eau bout à nouveau après avoir plongé les pâtes. C'est à ce moment que démarre le temps de cuisson indiqué.")],
      ["minuteur pâtes", "minuteur cuisson pâtes", "temps de cuisson pâtes minuteur", "timer pâtes", "minuteur spaghetti", "minuteur pâtes al dente"],
      "cuisson des pâtes, de 8 à 12 minutes.", attrs='data-default-min="10"'),
    U("minuteur-classe", "Minuteur classe",
      "Minuteur pour la classe : compte à rebours en plein écran",
      "Minuteur de classe en ligne pour les enseignants : projetez un compte à rebours lisible, avec des décors adaptés. Gratuit, sans compte.",
      "Minuteur pour la classe",
      """    <p>Un minuteur projeté au tableau aide à rythmer une séance : travail en groupe, lecture, rangement, transitions. Il fonctionne dans le navigateur, sans installation, sur le vidéoprojecteur ou le tableau numérique.</p>

    <h2>Idées d'usage</h2>
    <ul>
      <li><strong>Travail en groupe</strong> : 5 à 10 minutes pour échanger, puis restitution.</li>
      <li><strong>Lecture silencieuse</strong> : 10 à 15 minutes.</li>
      <li><strong>Transitions</strong> : 2 minutes pour ranger ou changer d'activité.</li>
      <li><strong>Prises de parole</strong> : 1 à 3 minutes par élève.</li>
      <li><strong>Évaluations</strong> : voir le <a href="/minuteur-examen/">minuteur examen</a>.</li>
    </ul>
    <p class="durees">
      <a href="/minuteurs/2-minutes/">2 minutes</a>
      <a href="/minuteurs/5-minutes/">5 minutes</a>
      <a href="/minuteurs/10-minutes/">10 minutes</a>
      <a href="/minuteurs/15-minutes/">15 minutes</a>
      <a href="/minuteurs/20-minutes/">20 minutes</a>
    </p>

    <h2>Pensé pour la projection</h2>
    <ul>
      <li><strong>Plein écran</strong> épuré : seul le temps est affiché.</li>
      <li><strong>Fond « Classe »</strong> et autres décors, ou une couleur claire pour une meilleure lisibilité.</li>
      <li><strong>Un clic</strong> sur le minuteur le lance ou le met en pause.</li>
      <li><strong>Aucun compte</strong>, aucune donnée envoyée.</li>
    </ul>""",
      [("Le minuteur fonctionne-t-il sur un tableau numérique ?", "Oui, dans n'importe quel navigateur récent. Ouvrez la page, passez en plein écran et lancez."),
       ("Y a-t-il des fenêtres intempestives en classe ?", "Non : le minuteur reste sobre, sans fenêtre qui s'ouvre pendant l'exercice.")],
      ["minuteur classe", "minuteur pour la classe", "minuteur enseignant", "minuteur école", "minuteur maternelle", "minuteur tableau numérique", "classroom timer"],
      "un compte à rebours lisible, à projeter en classe.", attrs='data-default-min="5"'),
    U("minuteur-enfant", "Minuteur enfants",
      "Minuteur pour enfants : devoirs, brossage, écrans, en ligne",
      "Minuteur pour enfants : devoirs, brossage des dents, temps d'écran, rangement. Un compte à rebours visuel, gratuit et en plein écran.",
      "Minuteur pour enfants",
      """    <p>Un minuteur visuel aide les enfants à comprendre le temps qui passe : l'anneau se vide petit à petit, et la sonnerie douce prévient de la fin.</p>
    <div class="cta-row">
      <a class="cta" href="{seq:enfant}">Devoirs 15 min + pause 5 min</a>
      <a class="cta" href="{seq:brossage}">Brossage des dents</a>
    </div>

    <h2>Idées d'usage</h2>
    <ul>
      <li><strong>Devoirs</strong> : 10 à 15 minutes de travail, puis une pause.</li>
      <li><strong>Brossage des dents</strong> : <a href="/minuteur-brossage-dents/">2 minutes</a>.</li>
      <li><strong>Temps d'écran</strong> : 20 ou 30 minutes, avec une fin annoncée.</li>
      <li><strong>Rangement</strong> : 5 minutes pour une course contre la montre.</li>
      <li><strong>Tour de jeu</strong> : <a href="/minuteurs/1-minute/">1 minute</a> chacun.</li>
    </ul>

    <h2>Un décor qui plaît</h2>
    <p>Choisissez un fond dans le menu : Nuage rose, Soleil pastel, Jardin, Vacances… Le style « anneau » est le plus facile à lire pour un enfant : il suffit de regarder l'anneau diminuer.</p>""",
      [("Quelle durée choisir pour un jeune enfant ?", "Des durées courtes, de 5 à 10 minutes, fonctionnent mieux, avec une fin annoncée à l'avance."),
       ("Les enfants peuvent-ils l'utiliser seuls ?", "Oui : un clic sur le minuteur le lance. Le plein écran limite les distractions.")],
      ["minuteur enfant", "minuteur pour enfants", "minuteur visuel enfant", "minuteur devoirs enfant", "minuteur temps d'écran", "timer enfant"],
      "devoirs, brossage, écrans : un minuteur visuel pour les enfants.", attrs='data-default-min="10"'),
    U("minuteur-sport", "Minuteur sport",
      "Minuteur sport en ligne : Tabata, HIIT, boxe, intervalles",
      "Minuteur de sport en ligne : Tabata 20/10, HIIT 40/20, rounds de boxe, circuit training. Effort et repos enchaînés, bips, plein écran. Gratuit.",
      "Minuteur sport : Tabata, HIIT et intervalles",
      """    <p>Pour un entraînement par intervalles, le mode avancé enchaîne seul les efforts et les repos, avec des bips pour changer d'exercice sans regarder l'écran. Choisissez un modèle :</p>
    <div class="cta-row">
      <a class="cta" href="{seq:tabata}">Tabata 20/10 × 8</a>
      <a class="cta" href="{seq:hiit}">HIIT 40/20 × 8</a>
      <a class="cta" href="{seq:boxe}">Boxe 3 min / 1 min × 6</a>
    </div>

    <h2>Les formats courants</h2>
    <ul>
      <li><strong>Tabata</strong> : 20 secondes d'effort, 10 secondes de repos, 8 fois (4 minutes).</li>
      <li><strong>HIIT 40/20</strong> : 40 secondes d'effort, 20 secondes de repos.</li>
      <li><strong>Boxe</strong> : rounds de 3 minutes, repos d'une minute.</li>
      <li><strong>Circuit training</strong> : 30 à 45 secondes par exercice, 10 à 15 secondes de transition.</li>
    </ul>

    <h2>Pour s'entraîner confortablement</h2>
    <ul>
      <li>Un <strong>compte à rebours de départ</strong> de 5 ou 10 secondes pour se mettre en position.</li>
      <li>Un <strong>signal avant la fin</strong> de l'étape (10 secondes).</li>
      <li>Le <strong>plein écran</strong> sur une tablette posée au sol, lisible de loin.</li>
      <li>Les fonds « Salle de sport », « Salle de boxe » et « Piste ».</li>
    </ul>
    <p>Pour un temps libre sans intervalles, utilisez le <a href="/chronometre/">chronomètre</a>, ou une durée courante comme <a href="/minuteurs/30-secondes/">30 secondes</a> ou <a href="/minuteurs/1-minute/">1 minute</a>.</p>""",
      [("Comment régler un Tabata ?", "Cliquez sur « Tabata 20/10 × 8 » ci-dessus : le mode avancé se charge avec huit séries de 20 secondes d'effort et 10 secondes de repos."),
       ("Les bips fonctionnent-ils sur téléphone ?", "Oui, mais sur téléphone les sons peuvent être coupés si l'écran se verrouille. Gardez l'écran allumé ou utilisez le plein écran.")],
      ["minuteur sport", "minuteur tabata", "minuteur hiit", "minuteur intervalles", "minuteur boxe", "minuteur circuit training", "timer tabata en ligne", "minuteur fractionné"],
      "Tabata, HIIT, boxe : effort et repos enchaînés avec des bips.", attrs='data-default-min="1"'),
    U("minuteur-meditation", "Minuteur méditation",
      "Minuteur de méditation et de respiration en ligne",
      "Minuteur de méditation en ligne : sonnerie douce, respiration 4-7-8 et respiration carrée, plein écran apaisant. Gratuit.",
      "Minuteur de méditation et de respiration",
      """    <p>Un minuteur de méditation doit être discret : une sonnerie douce, un décor calme, rien qui distraie. Réglez la durée, fermez les yeux, et laissez le minuteur sonner à votre place.</p>
    <div class="cta-row">
      <a class="cta" href="{seq:respi478}">Respiration 4-7-8</a>
      <a class="cta" href="{seq:carree}">Respiration carrée</a>
    </div>

    <h2>Durées courantes</h2>
    <p class="durees">
      <a href="/minuteurs/5-minutes/">5 minutes</a>
      <a href="/minuteurs/10-minutes/">10 minutes</a>
      <a href="/minuteurs/15-minutes/">15 minutes</a>
      <a href="/minuteurs/20-minutes/">20 minutes</a>
    </p>

    <h2>Respirations guidées</h2>
    <ul>
      <li><strong>4-7-8</strong> : inspirer 4 secondes, retenir 7 secondes, expirer 8 secondes.</li>
      <li><strong>Respiration carrée</strong> : inspirer, retenir, expirer, rester à vide, chacun 4 secondes.</li>
    </ul>
    <p>Un bip marque chaque changement de phase, sans qu'il soit nécessaire de regarder l'écran.</p>

    <h2>Pour un décor apaisant</h2>
    <p>Choisissez un fond calme : Aurore, Lac, Forêt ou Matcha (<a href="/minuteur-aesthetic/">voir les styles</a>), et la sonnerie « Douce ». Ces exercices ne remplacent pas un avis médical.</p>""",
      [("Quelle durée pour méditer quand on débute ?", "Cinq à dix minutes sont un bon point de départ. Augmentez progressivement si cela vous convient."),
       ("La sonnerie est-elle douce ?", "Oui : le son « Douce » est le son par défaut, et le volume se règle dans le mode avancé.")],
      ["minuteur méditation", "minuteur méditation sonnerie douce", "minuteur respiration", "respiration 4-7-8 minuteur", "cohérence cardiaque minuteur", "timer méditation"],
      "une sonnerie douce, et des respirations guidées par bips.", attrs='data-default-min="10"'),
    U("minuteur-sieste", "Minuteur sieste",
      "Minuteur sieste en ligne : 20 minutes pour récupérer",
      "Minuteur de sieste en ligne : 20 minutes pour une sieste courte, ou 90 minutes pour un cycle complet. Sonnerie douce, gratuit.",
      "Minuteur sieste",
      """    <p>Une sieste courte, de 15 à 20 minutes, aide souvent à récupérer sans tomber dans un sommeil trop profond. Ce minuteur est réglé sur 20 minutes, avec une sonnerie douce pour un réveil en douceur.</p>

    <h2>Choisir la durée</h2>
    <ul>
      <li><a href="/minuteurs/15-minutes/">15 minutes</a> : récupération rapide.</li>
      <li><a href="/minuteurs/20-minutes/">20 minutes</a> : la sieste courte la plus courante.</li>
      <li><a href="/minuteurs/90-minutes/">90 minutes</a> : un cycle de sommeil complet, pour les longues siestes.</li>
    </ul>

    <h2>Avant de s'allonger</h2>
    <ul>
      <li>Réglez le volume de la sonnerie dans le mode avancé, assez fort pour vous réveiller sans vous faire sursauter.</li>
      <li>Gardez l'appareil branché et la page ouverte.</li>
      <li>Choisissez un fond sombre ou calme, et activez le plein écran pour ne pas être gêné par la lumière.</li>
    </ul>
    <p>Si vous souffrez de troubles du sommeil, demandez conseil à un professionnel de santé.</p>""",
      [("Quelle est la durée idéale d'une sieste ?", "Entre 15 et 20 minutes pour une sieste courte. Une sieste plus longue peut donner une sensation de grogue au réveil."),
       ("Le minuteur sonne-t-il si le téléphone est verrouillé ?", "Cela dépend du téléphone : gardez l'écran allumé ou utilisez une alarme du téléphone en secours pour être sûr de vous réveiller.")],
      ["minuteur sieste", "minuteur sieste 20 minutes", "minuteur power nap", "timer sieste", "minuteur 20 minutes sieste"],
      "20 minutes avec une sonnerie douce.", attrs='data-default-min="20"'),
    U("minuteur-aesthetic", "Minuteur esthétique",
      "Minuteur aesthetic : un minuteur esthétique, pastel, étude et Pomodoro",
      "Minuteur aesthetic en ligne : fonds pastel, matcha, boho, cahier, aurore. Un minuteur esthétique et apaisant pour étudier, travailler ou méditer. Gratuit.",
      "Minuteur esthétique (aesthetic) en ligne",
      """    <p>Un minuteur peut être beau. Choisissez un décor doux, un style d'horloge, et gardez-le en plein écran pendant que vous étudiez ou que vous travaillez. Cliquez sur un style pour l'essayer :</p>
    <p class="durees">
      <a href="#soleil">Soleil pastel</a>
      <a href="#matcha">Matcha</a>
      <a href="#boho">Boho</a>
      <a href="#nuagerose">Nuage rose</a>
      <a href="#cahier">Cahier</a>
      <a href="#aurore">Aurore</a>
    </p>

    <h2>Les styles esthétiques</h2>
    <ul>
      <li><strong>Soleil pastel</strong> : un coucher de soleil rose et lavande, très doux.</li>
      <li><strong>Matcha</strong> : des feuilles et un bol de thé vert sur fond sauge.</li>
      <li><strong>Boho</strong> : des arches terracotta et de l'herbe de la pampa, sur du beige.</li>
      <li><strong>Nuage rose</strong> : un ciel rose avec la lune et les étoiles.</li>
      <li><strong>Cahier</strong> : un papier à points avec du masking tape, un crayon et un post-it, pour étudier.</li>
      <li><strong>Aurore</strong> : une aurore boréale pastel au-dessus de sapins enneigés.</li>
    </ul>
    <p>Vous trouverez aussi des couleurs unies douces (Matcha, Beige, Rose poudré, Bleu brume, Lavande, Pêche…) dans le menu <strong>Fond</strong>, et votre propre image si vous préférez.</p>

    <h2>Pour étudier ou travailler</h2>
    <ul>
      <li>Lancez un <a href="/minuteur-pomodoro/">Pomodoro</a> avec le fond « Cahier » pour une ambiance « study with me ».</li>
      <li>Utilisez la <strong>fenêtre flottante</strong> pour garder le minuteur à côté de votre travail.</li>
      <li>Passez en <strong>plein écran</strong> sur un second écran ou une tablette.</li>
    </ul>

    <h2>Un style d'horloge à votre goût</h2>
    <p>Le menu <strong>Style</strong> change le cadran : anneau, traits, horloge à aiguilles ou chiffres. L'<a href="/horloge/">horloge en ligne</a> propose aussi des styles « mots » et « flip ».</p>""",
      [("Les fonds sont-ils gratuits ?", "Oui, tous les fonds sont gratuits et sans compte. Votre choix est mémorisé dans votre navigateur."),
       ("Puis-je mettre ma propre image ?", "Oui, depuis le menu Fond avec « Importer une image ». Elle reste sur votre appareil.")],
      ["minuteur aesthetic", "minuteur esthétique", "timer aesthetic", "minuteur pastel", "minuteur pomodoro aesthetic", "study timer aesthetic", "minuteur étude aesthétique", "minuteur matcha"],
      "des fonds pastel, matcha, boho, cahier et aurore.", attrs='data-default-min="25" data-fond="soleil"'),
]


# ---------- comptes à rebours jusqu'à une date ----------
HOWTO = """    <h2>Comment utiliser ce compte à rebours</h2>
    <ol>
      <li>Le compte à rebours est déjà réglé : il affiche les jours restants, puis les heures, minutes et secondes.</li>
      <li>Pour une autre date, ouvrez le <strong>menu</strong> et choisissez un autre événement, ou « Une date de mon choix ».</li>
      <li>Passez en <strong>plein écran</strong> (touche <kbd>F</kbd>) pour l'afficher sur un écran ou un vidéoprojecteur.</li>
      <li>Changez le <strong>style</strong> (anneau, traits, chiffres) et le <strong>fond</strong> à votre goût.</li>
    </ol>
    <p>L'anneau se vide pendant les 30 derniers jours avant la date. Le calcul se fait avec l'heure de votre appareil, sans rien envoyer sur internet.</p>"""


def C(slug, ev, short, title, desc, h1, lead, factsh, facts, ideas, faq, tags, blurb, hub=False):
    content = "    <p>%s</p>\n\n    <h2>%s</h2>\n    <p>%s</p>\n\n    <h2>Pour quoi faire ?</h2>\n    <ul>\n%s\n    </ul>\n\n%s" % (
        lead, factsh, facts, "\n".join("      <li>%s</li>" % x for x in ideas), HOWTO)
    attrs = 'data-start="cdate"' + (' data-event="%s"' % ev if ev else "")
    u = U(slug, short, title, desc, h1, content, faq, tags, blurb, attrs=attrs, app=hub)
    u["cd"] = True
    u["hub"] = hub
    return u


USAGES += [
    C("compte-a-rebours", "", "Compte à rebours",
      "Compte à rebours en ligne gratuit : jusqu'à une date, en plein écran",
      "Compte à rebours en ligne jusqu'à une date : Noël, Nouvel An, vacances, anniversaire. Jours, heures, minutes, secondes en plein écran. Gratuit.",
      "Compte à rebours en ligne gratuit",
      "Combien de jours, d'heures et de minutes avant une date ? Choisissez un événement (Noël, Nouvel An, vacances d'été…) ou votre propre date : le compte à rebours affiche le temps restant, en grand, jusqu'à la seconde.",
      "Un compte à rebours pour chaque occasion",
      "Les événements les plus courants sont déjà prêts : <a href=\"/compte-a-rebours-noel/\">Noël</a>, <a href=\"/compte-a-rebours-nouvel-an/\">Nouvel An</a>, <a href=\"/compte-a-rebours-vacances-ete/\">vacances d'été</a>, <a href=\"/compte-a-rebours-saint-valentin/\">Saint-Valentin</a>… Pour une date personnelle (anniversaire, mariage, voyage), choisissez « Une date de mon choix » dans le menu.",
      ["Compter les jours avant un voyage, un mariage, une naissance ou un examen.", "Afficher un décompte sur un écran pendant une fête ou un événement.", "Suivre les jours restants avant les vacances ou la rentrée.", "Passer le décompte en plein écran pour la soirée du Nouvel An."],
      [("Comment faire un compte à rebours jusqu'à une date ?", "Ouvrez le menu, choisissez « Une date de mon choix », puis indiquez la date (et l'heure si vous voulez). Le compte à rebours démarre tout de suite."),
       ("Le compte à rebours reste-t-il exact ?", "Oui : il est calculé à partir de l'heure de votre appareil, il ne prend pas de retard si l'onglet est en arrière-plan."),
       ("Puis-je compter en minutes plutôt qu'en jours ?", "Oui, pour un décompte court utilisez le <a href=\"/\">minuteur en ligne</a>.")],
      ["compte à rebours en ligne", "compte à rebours jusqu'à une date", "compte à rebours gratuit", "compte à rebours plein écran", "combien de jours avant", "décompte en ligne", "countdown en ligne"],
      "Noël, Nouvel An, vacances ou une date de votre choix, en jours, heures et secondes.", hub=True),
    C("compte-a-rebours-noel", "noel", "Compte à rebours Noël",
      "Compte à rebours Noël : combien de jours avant Noël ? En direct",
      "Compte à rebours jusqu'à Noël : jours, heures, minutes et secondes avant le 25 décembre, en plein écran. Gratuit.",
      "Compte à rebours jusqu'à Noël",
      "Combien de temps avant Noël ? Ce compte à rebours affiche en direct les jours, heures, minutes et secondes restants avant le 25 décembre.",
      "Noël, c'est le 25 décembre",
      "Le réveillon a lieu le soir du 24 décembre. Le compte à rebours vise le 25 décembre à minuit : le jour J, il affiche « Jour J ». Une fois Noël passé, il repart vers le Noël suivant.",
      ["Suivre le calendrier de l'Avent, qui commence le 1er décembre.", "Faire patienter les enfants avec un compte à rebours à l'écran.", "Afficher le décompte en plein écran lors d'une fête ou d'une soirée.", "Choisir le fond « Noël » dans le menu pour un décor de saison."],
      [("Quelle est la date de Noël ?", "Le 25 décembre, chaque année. Le réveillon est le soir du 24."),
       ("Le décompte tient-il compte de mon fuseau horaire ?", "Oui : il utilise l'heure de votre appareil, et vise le 25 décembre à minuit chez vous.")],
      ["compte à rebours Noël", "combien de jours avant Noël", "décompte Noël", "countdown Noël", "jours avant Noël", "compte à rebours Noël plein écran"],
      "les jours, heures et secondes avant le 25 décembre."),
    C("compte-a-rebours-nouvel-an", "nouvel-an", "Compte à rebours Nouvel An",
      "Compte à rebours Nouvel An : minuit en direct, plein écran",
      "Compte à rebours jusqu'au Nouvel An : jours, heures, minutes et secondes avant le 1er janvier à minuit, en plein écran. Gratuit.",
      "Compte à rebours jusqu'au Nouvel An",
      "Quel temps avant la nouvelle année ? Ce compte à rebours vise le 1er janvier à minuit et peut s'afficher en plein écran pour la soirée du réveillon.",
      "Le Nouvel An, c'est le 1er janvier",
      "Le compte à rebours vise le 1er janvier à 00:00, heure de votre appareil. Le soir du 31 décembre, passez en plein écran : les dernières secondes s'affichent en grand.",
      ["Afficher le décompte sur la télévision ou un vidéoprojecteur pendant la soirée.", "Suivre le nombre de jours avant la nouvelle année.", "Compter les dernières minutes avant minuit avec les invités.", "Choisir un fond festif ou sombre dans le menu."],
      [("À quelle heure démarre la nouvelle année ?", "À minuit, le 1er janvier à 00:00, selon l'heure de votre appareil."),
       ("Comment l'afficher sur une télévision ?", "Ouvrez la page sur la télévision (navigateur ou en recopiant l'écran) et passez en plein écran avec la touche F.")],
      ["compte à rebours Nouvel An", "décompte minuit", "compte à rebours 31 décembre", "countdown nouvelle année", "combien de jours avant le nouvel an"],
      "le décompte jusqu'à minuit, le 1er janvier."),
    C("compte-a-rebours-saint-valentin", "saint-valentin", "Compte à rebours Saint-Valentin",
      "Compte à rebours Saint-Valentin : jours restants avant le 14 février",
      "Compte à rebours jusqu'à la Saint-Valentin : jours, heures et minutes avant le 14 février, en plein écran. Gratuit.",
      "Compte à rebours jusqu'à la Saint-Valentin",
      "Combien de jours avant la Saint-Valentin ? Ce compte à rebours vise le 14 février et affiche en direct le temps restant.",
      "La Saint-Valentin, c'est le 14 février",
      "Le compte à rebours vise le 14 février à minuit. Le jour J, il affiche « Jour J » ; ensuite, il repart vers l'année suivante.",
      ["Préparer un cadeau, une réservation ou une surprise à temps.", "Afficher un décompte pour un couple, une classe ou un commerce.", "Choisir le fond « Nuage rose » dans le menu pour une ambiance douce."],
      [("Quelle est la date de la Saint-Valentin ?", "Le 14 février, chaque année.")],
      ["compte à rebours Saint-Valentin", "combien de jours avant la Saint-Valentin", "décompte 14 février", "jours avant Saint-Valentin"],
      "les jours restants avant le 14 février."),
    C("compte-a-rebours-paques", "paques", "Compte à rebours Pâques",
      "Compte à rebours Pâques : combien de jours avant Pâques ?",
      "Compte à rebours jusqu'à Pâques : jours, heures et minutes avant le dimanche de Pâques, calculé automatiquement. Gratuit.",
      "Compte à rebours jusqu'à Pâques",
      "Combien de jours avant Pâques ? La date change chaque année : le compte à rebours la calcule pour vous et affiche le temps restant en direct.",
      "La date de Pâques change chaque année",
      "Pâques tombe un dimanche, entre le 22 mars et le 25 avril, le dimanche suivant la première pleine lune de printemps. Le lundi de Pâques est férié en France. Le compte à rebours vise le dimanche de Pâques à minuit.",
      ["Préparer le repas, la chasse aux œufs ou un week-end prolongé.", "Compter les jours avant le lundi de Pâques, férié en France.", "Afficher le décompte en classe ou en famille."],
      [("Pourquoi la date de Pâques change-t-elle ?", "Elle dépend de la lune : Pâques est le dimanche qui suit la première pleine lune du printemps."),
       ("Le lundi de Pâques est-il férié ?", "Oui, en France, le lundi de Pâques est un jour férié.")],
      ["compte à rebours Pâques", "combien de jours avant Pâques", "date de Pâques", "décompte Pâques"],
      "le dimanche de Pâques, calculé chaque année."),
    C("compte-a-rebours-fete-des-meres", "fete-des-meres", "Compte à rebours fête des mères",
      "Compte à rebours fête des mères : combien de jours avant ?",
      "Compte à rebours jusqu'à la fête des mères : jours, heures et minutes avant le dimanche de la fête, calculé automatiquement. Gratuit.",
      "Compte à rebours jusqu'à la fête des mères",
      "Combien de jours avant la fête des mères ? Le compte à rebours calcule la date de l'année et affiche le temps restant.",
      "Quand a lieu la fête des mères ?",
      "En France, c'est le dernier dimanche de mai, sauf si ce jour est celui de la Pentecôte : la fête a alors lieu le premier dimanche de juin. Le compte à rebours applique cette règle pour vous.",
      ["Penser à un cadeau, une carte ou une réservation à temps.", "Organiser une surprise en famille.", "Voir combien de jours il reste avant le dimanche de la fête."],
      [("Quelle est la date de la fête des mères en France ?", "Le dernier dimanche de mai, sauf s'il coïncide avec la Pentecôte : dans ce cas, le premier dimanche de juin.")],
      ["compte à rebours fête des mères", "combien de jours avant la fête des mères", "date fête des mères", "décompte fête des mères"],
      "le dimanche de la fête, calculé chaque année."),
    C("compte-a-rebours-halloween", "halloween", "Compte à rebours Halloween",
      "Compte à rebours Halloween : combien de jours avant le 31 octobre ?",
      "Compte à rebours jusqu'à Halloween : jours, heures et minutes avant le 31 octobre, en plein écran. Gratuit.",
      "Compte à rebours jusqu'à Halloween",
      "Combien de jours avant Halloween ? Le compte à rebours vise le 31 octobre et affiche le temps restant, jusqu'à la seconde.",
      "Halloween, c'est le 31 octobre",
      "Le compte à rebours vise le 31 octobre à minuit. Le jour même, il affiche « Jour J ».",
      ["Préparer un déguisement, une décoration ou une soirée.", "Afficher le décompte sur un écran pendant une fête.", "Choisir le fond « Ville de nuit » dans le menu pour une ambiance sombre."],
      [("Quelle est la date d'Halloween ?", "Le 31 octobre, chaque année.")],
      ["compte à rebours Halloween", "combien de jours avant Halloween", "décompte 31 octobre", "countdown Halloween"],
      "les jours avant le 31 octobre."),
    C("compte-a-rebours-black-friday", "black-friday", "Compte à rebours Black Friday",
      "Compte à rebours Black Friday : combien de jours avant ?",
      "Compte à rebours jusqu'au Black Friday : jours, heures et minutes avant le vendredi suivant le quatrième jeudi de novembre. Gratuit.",
      "Compte à rebours jusqu'au Black Friday",
      "Combien de temps avant le Black Friday ? La date change chaque année : le compte à rebours la calcule et affiche le temps restant.",
      "Quand a lieu le Black Friday ?",
      "Le Black Friday tombe le vendredi qui suit le quatrième jeudi de novembre (le jour de Thanksgiving aux États-Unis). Le compte à rebours vise ce vendredi à minuit.",
      ["Préparer une liste d'achats et fixer un budget à l'avance.", "Afficher un décompte pour une boutique ou un événement.", "Voir le temps restant avant le début des promotions."],
      [("Quelle est la date du Black Friday ?", "Le vendredi après le quatrième jeudi de novembre ; le compte à rebours la calcule pour l'année en cours.")],
      ["compte à rebours Black Friday", "combien de jours avant le Black Friday", "date Black Friday", "décompte Black Friday"],
      "le vendredi après le quatrième jeudi de novembre."),
    C("compte-a-rebours-14-juillet", "14-juillet", "Compte à rebours 14 juillet",
      "Compte à rebours 14 juillet : jours restants avant la fête nationale",
      "Compte à rebours jusqu'au 14 juillet, la fête nationale : jours, heures et minutes restants, en plein écran. Gratuit.",
      "Compte à rebours jusqu'au 14 juillet",
      "Combien de jours avant le 14 juillet ? Le compte à rebours affiche le temps restant avant la fête nationale.",
      "Le 14 juillet, c'est la fête nationale",
      "Le compte à rebours vise le 14 juillet à minuit. Le jour J, il affiche « Jour J » ; ensuite, il repart vers l'année suivante.",
      ["Préparer le feu d'artifice, le bal ou le pique-nique.", "Compter les jours avant le jour férié.", "Afficher le décompte lors d'un événement."],
      [("Le 14 juillet est-il férié ?", "Oui, en France, c'est un jour férié.")],
      ["compte à rebours 14 juillet", "combien de jours avant le 14 juillet", "décompte fête nationale"],
      "les jours avant la fête nationale."),
    C("compte-a-rebours-fete-de-la-musique", "fete-de-la-musique", "Compte à rebours fête de la musique",
      "Compte à rebours fête de la musique : jours avant le 21 juin",
      "Compte à rebours jusqu'à la fête de la musique : jours, heures et minutes avant le 21 juin. Gratuit, sans inscription, sans téléchargement.",
      "Compte à rebours jusqu'à la fête de la musique",
      "Combien de jours avant la fête de la musique ? Le compte à rebours vise le 21 juin et affiche le temps restant.",
      "La fête de la musique, c'est le 21 juin",
      "Elle a lieu chaque année le 21 juin, jour du solstice d'été. Le compte à rebours vise cette date à minuit.",
      ["Préparer un concert, un groupe ou une sortie.", "Afficher un décompte pour une association ou un bar.", "Compter les jours avant l'été."],
      [("Quand a lieu la fête de la musique ?", "Chaque année le 21 juin.")],
      ["compte à rebours fête de la musique", "combien de jours avant la fête de la musique", "décompte 21 juin"],
      "les jours avant le 21 juin."),
    C("compte-a-rebours-vacances-ete", "vacances-ete", "Compte à rebours vacances d'été",
      "Compte à rebours vacances d'été : jours avant les vacances",
      "Compte à rebours jusqu'aux vacances d'été scolaires : jours, heures et minutes avant le début des vacances, selon le calendrier officiel.",
      "Compte à rebours jusqu'aux vacances d'été",
      "Combien de jours avant les vacances d'été ? Ce compte à rebours vise le début officiel des vacances scolaires et affiche le temps restant en direct.",
      "Début des vacances d'été",
      "D'après le calendrier officiel du ministère de l'Éducation nationale (service-public.gouv.fr), les vacances d'été commencent le <strong>samedi 3 juillet 2027</strong> (puis le mardi 4 juillet 2028), pour toutes les zones. Le compte à rebours vise cette date à minuit.",
      ["Compter les jours de classe qui restent, en classe ou à la maison.", "Afficher le décompte en plein écran dans la salle ou sur un tableau numérique.", "Motiver les élèves et les équipes jusqu'aux congés.", "Choisir les fonds « Vacances » ou « Lac » dans le menu."],
      [("Quand commencent les vacances d'été ?", "Le samedi 3 juillet 2027, selon le calendrier officiel 2026-2027, valable pour toutes les zones."),
       ("Les dates sont-elles les mêmes pour toutes les zones ?", "Pour l'été, oui. Les vacances d'hiver et de printemps, en revanche, dépendent des zones A, B et C.")],
      ["compte à rebours vacances d'été", "combien de jours avant les vacances d'été", "décompte vacances scolaires", "jours avant les vacances", "compte à rebours vacances"],
      "les jours avant le début officiel des vacances scolaires."),
    C("compte-a-rebours-vacances-noel", "vacances-noel", "Compte à rebours vacances de Noël",
      "Compte à rebours vacances de Noël : jours avant les vacances",
      "Compte à rebours jusqu'aux vacances de Noël scolaires : jours, heures et minutes avant le samedi 19 décembre 2026. Gratuit.",
      "Compte à rebours jusqu'aux vacances de Noël",
      "Combien de jours avant les vacances de Noël ? Ce compte à rebours vise le début officiel des vacances scolaires.",
      "Début des vacances de Noël",
      "Selon le calendrier officiel (service-public.gouv.fr), les vacances de Noël 2026-2027 vont du <strong>samedi 19 décembre 2026 au lundi 4 janvier 2027</strong>, pour toutes les zones. Le compte à rebours vise le samedi 19 décembre à minuit.",
      ["Compter les derniers jours de classe avant les fêtes.", "Afficher le décompte en classe, en plein écran.", "Préparer un voyage ou les fêtes de fin d'année."],
      [("Quand commencent les vacances de Noël ?", "Le samedi 19 décembre 2026, avec un retour en classe le lundi 4 janvier 2027.")],
      ["compte à rebours vacances de Noël", "combien de jours avant les vacances de Noël", "décompte vacances Noël"],
      "les jours avant le samedi 19 décembre 2026."),
    C("compte-a-rebours-vacances-toussaint", "vacances-toussaint", "Compte à rebours vacances de la Toussaint",
      "Compte à rebours vacances de la Toussaint : combien de jours avant ?",
      "Compte à rebours jusqu'aux vacances de la Toussaint scolaires : jours, heures et minutes avant le samedi 23 octobre 2027. Gratuit.",
      "Compte à rebours jusqu'aux vacances de la Toussaint",
      "Combien de jours avant les vacances de la Toussaint ? Le compte à rebours vise le début officiel des vacances scolaires.",
      "Début des vacances de la Toussaint",
      "Selon le calendrier officiel (service-public.gouv.fr), les vacances de la Toussaint 2027-2028 vont du <strong>samedi 23 octobre au lundi 8 novembre 2027</strong>, pour toutes les zones.",
      ["Compter les derniers jours avant la pause d'automne.", "Afficher le décompte en classe, en plein écran."],
      [("Quand commencent les vacances de la Toussaint 2027 ?", "Le samedi 23 octobre 2027, avec un retour le lundi 8 novembre.")],
      ["compte à rebours vacances de la Toussaint", "combien de jours avant les vacances de la Toussaint", "décompte vacances Toussaint"],
      "les jours avant le samedi 23 octobre 2027."),
    C("compte-a-rebours-rentree", "rentree", "Compte à rebours rentrée scolaire",
      "Compte à rebours rentrée scolaire : jours avant la rentrée",
      "Compte à rebours jusqu'à la rentrée scolaire : jours, heures et minutes avant le jeudi 2 septembre 2027. Gratuit.",
      "Compte à rebours jusqu'à la rentrée scolaire",
      "Combien de jours avant la rentrée ? Le compte à rebours vise la rentrée officielle et affiche le temps restant.",
      "Date de la rentrée",
      "Selon le calendrier officiel (service-public.gouv.fr), la rentrée 2027-2028 a lieu le <strong>jeudi 2 septembre 2027</strong>.",
      ["Préparer les fournitures, l'emploi du temps et les affaires.", "Compter les derniers jours de vacances.", "Afficher le décompte en famille."],
      [("Quelle est la date de la rentrée 2027 ?", "Le jeudi 2 septembre 2027, d'après le calendrier officiel.")],
      ["compte à rebours rentrée", "combien de jours avant la rentrée", "décompte rentrée scolaire", "jours avant la rentrée"],
      "les jours avant le jeudi 2 septembre 2027."),
    C("compte-a-rebours-anniversaire", "date", "Compte à rebours anniversaire",
      "Compte à rebours anniversaire : combien de jours avant ? Date au choix",
      "Compte à rebours jusqu'à un anniversaire : choisissez la date et suivez les jours, heures et minutes restants. Gratuit, sans inscription, sans téléchargement.",
      "Compte à rebours jusqu'à un anniversaire",
      "Combien de jours avant votre anniversaire, ou celui d'un proche ? Choisissez la date dans le menu : le compte à rebours affiche le temps restant en direct.",
      "Comment régler la date",
      "Ouvrez le <strong>menu</strong>, puis « Réglages du compte à rebours » : « Jusqu'à » est déjà sur « Une date de mon choix ». Indiquez la date (et l'heure de la fête si vous voulez) et donnez un nom, par exemple « Anniversaire de Léa ».",
      ["Faire patienter les enfants avant leur fête.", "Préparer la fête, les invitations et le cadeau à temps.", "Afficher le décompte en plein écran le jour de la fête.", "Garder la date mémorisée : le navigateur s'en souvient."],
      [("La date est-elle conservée ?", "Oui, dans votre navigateur, sur cet appareil. Elle n'est envoyée nulle part.")],
      ["compte à rebours anniversaire", "combien de jours avant mon anniversaire", "décompte anniversaire", "countdown anniversaire"],
      "choisissez la date et suivez les jours restants."),
    C("compte-a-rebours-mariage", "date", "Compte à rebours mariage",
      "Compte à rebours mariage : combien de jours avant le grand jour ?",
      "Compte à rebours jusqu'à un mariage : choisissez la date et l'heure, et suivez les jours restants. Gratuit, sans inscription, sans téléchargement.",
      "Compte à rebours jusqu'au mariage",
      "Combien de jours avant le grand jour ? Choisissez la date (et l'heure de la cérémonie) : le compte à rebours affiche le temps restant en direct.",
      "Comment régler la date",
      "Ouvrez le <strong>menu</strong>, puis « Réglages du compte à rebours » : indiquez la date et l'heure, et donnez un nom, par exemple « Notre mariage ».",
      ["Suivre l'avancement des préparatifs semaine après semaine.", "Afficher le décompte sur un écran pendant la réception.", "Choisir un fond doux (Boho, Nuage rose) dans le menu."],
      [("Puis-je compter jusqu'à l'heure de la cérémonie ?", "Oui : indiquez l'heure dans « Heure (facultatif) ».")],
      ["compte à rebours mariage", "combien de jours avant mon mariage", "décompte mariage", "countdown mariage"],
      "choisissez la date et l'heure du grand jour."),
    C("compte-a-rebours-vacances", "date", "Compte à rebours vacances",
      "Compte à rebours vacances : combien de jours avant mon départ ?",
      "Compte à rebours jusqu'à vos vacances ou un voyage : choisissez la date de départ et suivez les jours, heures et minutes restants. Gratuit.",
      "Compte à rebours jusqu'aux vacances ou au départ en voyage",
      "Combien de jours avant votre départ ? Choisissez la date (et l'heure du train ou du vol) : le compte à rebours affiche le temps restant en direct.",
      "Comment régler la date",
      "Ouvrez le <strong>menu</strong>, puis « Réglages du compte à rebours » : indiquez la date de départ, l'heure si vous voulez, et un nom, par exemple « Départ en Italie ». Pour les vacances scolaires officielles, voir <a href=\"/compte-a-rebours-vacances-ete/\">vacances d'été</a> et <a href=\"/compte-a-rebours-vacances-noel/\">vacances de Noël</a>.",
      ["Compter les jours avant un voyage, un congé ou un séjour.", "Afficher le décompte jusqu'à l'heure d'un train ou d'un vol.", "Choisir le fond « Vacances » ou « Lac » dans le menu."],
      [("Puis-je compter jusqu'à l'heure de mon départ ?", "Oui : indiquez l'heure dans « Heure (facultatif) ».")],
      ["compte à rebours vacances", "combien de jours avant mes vacances", "décompte voyage", "compte à rebours départ"],
      "choisissez votre date de départ."),
]


# ---------- pages ajoutées : horloge et chronomètre plein écran, fête des pères, examens, voyage ----------
USAGES += [
    dict(slug="horloge-plein-ecran", short="Horloge plein écran",
         title="Horloge plein écran en ligne : grande, sobre",
         desc="Horloge en plein écran, lisible de loin : anneau, chiffres, flip ou horloge à lettres. Mode sombre, gratuite, sans compte.",
         h1="Horloge en plein écran",
         content="""    <p>Une grande horloge, lisible de loin, pour une salle de classe, un atelier, un bureau ou un second écran. Elle s'ouvre directement sur l'heure et passe en plein écran d'un clic.</p>

    <h2>Les styles disponibles</h2>
    <ul>
      <li><strong>Anneau</strong> : un cadran fin qui se remplit au fil des secondes.</li>
      <li><strong>Chiffres</strong> et <strong>Flip</strong> : l'heure en grand, comme une horloge de bureau.</li>
      <li><strong>Horloge à lettres</strong> : l'heure écrite en toutes lettres, pour une ambiance plus décorative.</li>
    </ul>

    <h2>Pour quoi faire ?</h2>
    <ul>
      <li>Afficher l'heure en classe ou en réunion sans y penser.</li>
      <li>Garder une horloge sur une tablette ou un vieil écran.</li>
      <li>Changer le fond (couleur, dessin ou votre propre image) dans le menu, ou en double-cliquant.</li>
    </ul>""",
         faq=[("Comment mettre l'horloge en plein écran ?", "Cliquez sur l'icône plein écran en haut à droite, ou appuyez sur la touche <kbd>F</kbd>. <kbd>Échap</kbd> pour quitter."),
              ("L'horloge fonctionne-t-elle sans connexion ?", "Oui, après une première visite le site reste disponible hors ligne.")],
         tags=["horloge plein écran", "horloge en ligne plein écran", "grande horloge en ligne", "horloge sombre", "horloge flip en ligne"],
         blurb="l'heure en grand, en plein écran.", attrs='data-start="horloge"', app=True),
    dict(slug="chronometre-plein-ecran", short="Chronomètre plein écran",
         title="Chronomètre plein écran en ligne : au centième",
         desc="Chronomètre en plein écran avec tours et centièmes de seconde. Plusieurs styles, mode sombre, gratuit, sans compte.",
         h1="Chronomètre en plein écran",
         content="""    <p>Un chronomètre lisible de loin, avec les centièmes de seconde et les tours. Lancez-le, passez en plein écran, posez l'écran où tout le monde le voit.</p>

    <h2>Utilisation</h2>
    <ol>
      <li>Appuyez sur <strong>Démarrer</strong> (ou sur la barre d'espace).</li>
      <li>Utilisez <strong>Tour</strong> pour noter un temps intermédiaire.</li>
      <li>Passez en plein écran avec l'icône en haut à droite.</li>
    </ol>

    <h2>Styles</h2>
    <p>Anneau, traits, chiffres ou flip : le style se change dans le menu, et le chronomètre garde votre choix.</p>""",
         faq=[("Le chronomètre est-il précis ?", "Il affiche les centièmes de seconde et se base sur l'horloge de l'appareil, pas sur un simple compteur : il reste juste même si l'onglet est en arrière-plan."),
              ("Peut-on garder les tours ?", "Oui, les tours s'affichent sous le chronomètre pendant la session.")],
         tags=["chronomètre plein écran", "chronomètre en ligne plein écran", "chronomètre centièmes de seconde", "stopwatch plein écran"],
         blurb="tours et centièmes, en grand.", attrs='data-start="chrono"', app=True),
    dict(slug="compte-a-rebours-fete-des-peres", short="Compte à rebours fête des pères",
         title="Compte à rebours fête des pères : combien de jours ?",
         desc="Compte à rebours jusqu'à la fête des pères : jours, heures et minutes avant le dimanche 20 juin 2027. Gratuit.",
         h1="Compte à rebours jusqu'à la fête des pères",
         content="""    <p>Combien de jours avant la fête des pères ? Le compte à rebours vise le troisième dimanche de juin et affiche le temps restant.</p>

    <h2>Date de la fête des pères</h2>
    <p>En France, la fête des pères tombe le <strong>troisième dimanche de juin</strong> : en 2027, ce sera le <strong>dimanche 20 juin 2027</strong>.</p>

    <h2>Pour quoi faire ?</h2>
    <ul>
      <li>Penser au cadeau ou à la carte à temps.</li>
      <li>Réserver un restaurant ou organiser un repas en famille.</li>
    </ul>""",
         faq=[("Quelle est la date de la fête des pères 2027 ?", "Le dimanche 20 juin 2027, troisième dimanche de juin.")],
         tags=["compte à rebours fête des pères", "combien de jours avant la fête des pères", "décompte fête des pères"],
         blurb="les jours avant le dimanche 20 juin 2027.", attrs='data-start="cdate" data-event="fete-des-peres"', app=False, cd=True, hub=False),
    dict(slug="compte-a-rebours-bac", short="Compte à rebours bac",
         title="Compte à rebours bac : combien de jours avant l'épreuve ?",
         desc="Compte à rebours jusqu'à votre épreuve du bac : choisissez la date, voyez les semaines, jours et heures restants. Gratuit.",
         h1="Compte à rebours jusqu'au bac",
         content="""    <p>Les dates des épreuves changent chaque année et selon les séries : choisissez la vôtre, et le compte à rebours affiche les semaines, jours, heures et minutes restants.</p>

    <h2>Comment faire</h2>
    <ol>
      <li>Cliquez sur « Choisir une date » en bas du cadran, puis sélectionnez le jour de votre épreuve.</li>
      <li>Cliquez sur le titre pour écrire par exemple « Philo » ou « Grand oral ».</li>
      <li>Le chiffre se met à jour tout seul : vous pouvez laisser la page ouverte.</li>
    </ol>

    <h2>Pour quoi faire ?</h2>
    <p>Répartir ses révisions sur le temps qui reste, et garder une vue claire de la fin. Vous pouvez aussi copier le lien du compte à rebours (menu, Réglages) pour le partager avec vos camarades.</p>""",
         faq=[("Où trouver les dates officielles du bac ?", "Sur le site du ministère de l'Éducation nationale (education.gouv.fr), qui publie le calendrier de chaque session."),
              ("Puis-je suivre plusieurs épreuves ?", "Un seul compte à rebours est affiché à la fois ; changez la date quand une épreuve est passée.")],
         tags=["compte à rebours bac", "combien de jours avant le bac", "décompte bac", "compte à rebours examen", "jours avant les épreuves"],
         blurb="vous choisissez la date de l'épreuve.", attrs='data-start="cdate" data-event="date"', app=False, cd=True, hub=False),
    dict(slug="compte-a-rebours-examen", short="Compte à rebours examen",
         title="Compte à rebours examen ou concours : jours restants",
         desc="Compte à rebours jusqu'à un examen ou un concours : choisissez la date et voyez semaines, jours et heures restants. Gratuit.",
         h1="Compte à rebours jusqu'à un examen ou un concours",
         content="""    <p>Partiels, concours, permis, certification : indiquez la date, le compte à rebours fait le reste.</p>

    <h2>Réglage en trois étapes</h2>
    <ol>
      <li>Cliquez sur « Choisir une date » et sélectionnez le jour de l'épreuve.</li>
      <li>Ajoutez l'heure dans le menu (Réglages) si elle compte.</li>
      <li>Donnez un titre en cliquant dessus, par exemple « Concours ».</li>
    </ol>

    <h2>Se motiver</h2>
    <p>Associez-le au <a href="/minuteur-revision/">minuteur de révision</a> et à votre suivi du temps travaillé.</p>""",
         faq=[("Peut-on ajouter l'heure de l'épreuve ?", "Oui, dans le menu, rubrique Réglages du compte à rebours : champ « Heure »."),
              ("Peut-on partager le compte à rebours ?", "Oui : « Copier le lien de ce compte à rebours » dans les Réglages.")],
         tags=["compte à rebours examen", "compte à rebours concours", "jours avant partiels", "décompte examen", "compte à rebours permis"],
         blurb="vous choisissez la date.", attrs='data-start="cdate" data-event="date"', app=False, cd=True, hub=False),
    dict(slug="compte-a-rebours-voyage", short="Compte à rebours voyage",
         title="Compte à rebours voyage : combien de jours avant le départ ?",
         desc="Compte à rebours jusqu'au départ en voyage : choisissez la date et voyez semaines, jours et heures restants. Gratuit.",
         h1="Compte à rebours jusqu'au départ en voyage",
         content="""    <p>Le départ approche : choisissez la date et suivez le temps restant, en semaines, jours et heures.</p>

    <h2>Comment faire</h2>
    <ol>
      <li>Cliquez sur « Choisir une date » en bas du cadran.</li>
      <li>Cliquez sur le titre pour écrire la destination.</li>
      <li>Copiez le lien dans les Réglages pour l'envoyer à ceux qui partent avec vous.</li>
    </ol>""",
         faq=[("Puis-je envoyer le compte à rebours à mes proches ?", "Oui, le lien copié contient la date et le titre : il s'ouvre directement sur le même compte à rebours.")],
         tags=["compte à rebours voyage", "compte à rebours vacances", "combien de jours avant le départ", "décompte départ en vacances"],
         blurb="vous choisissez la date du départ.", attrs='data-start="cdate" data-event="date"', app=False, cd=True, hub=False),
]

USAGES += [
    dict(slug="temps-ecoule", short="Temps écoulé",
         title="Temps écoulé depuis une date : combien de temps, en ligne",
         desc="Depuis combien de temps ? Choisissez une date de départ et voyez le temps écoulé en direct : mois, jours, heures, secondes. Arrêt du tabac, âge d'un enfant, couple. Gratuit.",
         h1="Temps écoulé depuis une date",
         content="""    <p>Un compte à rebours dans l'autre sens : choisissez une date de départ et voyez, en direct, le temps qui s'est écoulé jusqu'à maintenant, à la seconde près. Par exemple : « 8 mois depuis le 12 septembre 2025 ».</p>

    <h2>Comment faire</h2>
    <ol>
      <li>Cliquez sur « Choisir une date » sous le cadran, ou ouvrez le menu, Réglages, et entrez la date (et l'heure si vous voulez être précis).</li>
      <li>Cliquez sur le titre pour écrire par exemple « Sans fumer » ou « Léa ».</li>
      <li>Le temps se met à jour tout seul : laissez la page ouverte, ou copiez le lien pour la retrouver.</li>
    </ol>

    <h2>Pour quoi faire ?</h2>
    <ul>
      <li><strong>Arrêt du tabac</strong>, de l'alcool ou du sucre : combien de jours, de semaines et de mois sans.</li>
      <li><strong>Âge exact d'un enfant ou d'un bébé</strong> : en mois, en jours et en heures.</li>
      <li><strong>Depuis combien de temps en couple</strong>, mariés, amis, ou dans une entreprise.</li>
      <li>Un anniversaire, un déménagement, un événement : voir le temps qui a passé.</li>
    </ul>
    <p>Pour compter jusqu'à une date à venir, utilisez le <a href="/compte-a-rebours/">compte à rebours</a>. Les mêmes styles sont disponibles : anneau, traits, chiffres, flip, enluminure.</p>""",
         faq=[("Comment calculer le temps écoulé depuis une date ?", "Entrez la date de départ : le calcul se fait tout seul et se met à jour chaque seconde, en ans, mois, jours, heures, minutes et secondes."),
              ("Comment savoir depuis combien de temps j'ai arrêté de fumer ?", "Choisissez la date de votre dernière cigarette : vous voyez le temps écoulé en direct, sans aucun compte."),
              ("Comment connaître l'âge exact de mon enfant ?", "Mettez sa date de naissance (et l'heure) : l'âge s'affiche en mois, jours et heures, utile pour un bébé."),
              ("Depuis combien de temps sommes-nous en couple ?", "Entrez le jour où vous vous êtes mis en couple : la durée exacte s'affiche et avance chaque seconde."),
              ("Ma date est-elle enregistrée ?", "Uniquement dans votre navigateur, sur votre appareil. Le lien copié contient la date pour la retrouver ou la partager.")],
         tags=["temps écoulé depuis une date", "depuis combien de temps", "combien de temps depuis", "calculer durée depuis une date", "compteur arrêt du tabac", "âge exact bébé en mois", "depuis combien de temps en couple", "jours écoulés depuis"],
         blurb="depuis combien de temps, en direct.", attrs='data-start="cdate" data-event="date" data-dir="up"', app=False, cd=False, hub=False),
]

USAGES += [
    dict(slug="minuteur-to-do-list", short="Minuteur avec to-do list",
         title="Minuteur avec to-do list en ligne : travailler par tâche, gratuit",
         desc="Minuteur en ligne avec une to-do list intégrée : notez vos tâches, lancez le minuteur, cochez au fur et à mesure. Gratuit, sans inscription, suivi du temps de travail.",
         h1="Minuteur avec to-do list",
         content="""    <p>Une liste de tâches à côté d'un minuteur : c'est la façon la plus simple de rester concentré. Notez ce que vous avez à faire, lancez le minuteur, et cochez chaque tâche une fois terminée. Tout reste dans votre navigateur, sans compte.</p>

    <h2>Comment l'utiliser</h2>
    <ol>
      <li>Cliquez sur le petit post-it « To do » sur le côté de l'écran (en haut sur téléphone).</li>
      <li>Écrivez vos tâches : une ligne par chose à faire, puis validez avec Entrée.</li>
      <li>Lancez le minuteur (25 minutes pour un Pomodoro, par exemple) et travaillez sur la première tâche.</li>
      <li>Cochez la tâche quand elle est faite, puis recommencez avec la suivante.</li>
    </ol>

    <h2>Pourquoi associer minuteur et to-do list ?</h2>
    <ul>
      <li>Vous savez quoi faire quand le minuteur démarre : plus de temps perdu à hésiter.</li>
      <li>Une seule tâche à la fois, avec une durée précise : c'est le principe de la méthode <a href="/minuteur-pomodoro/">Pomodoro</a>.</li>
      <li>Voir les tâches cochées motive, et le <a href="/suivi/">suivi du temps de travail</a> garde la trace des heures passées.</li>
    </ul>

    <h2>À savoir</h2>
    <p>La to-do list est disponible avec le minuteur, le chronomètre et l'horloge. Elle est enregistrée sur votre appareil et reste là d'une visite à l'autre. Vous pouvez effacer les tâches terminées d'un clic.</p>""",
         faq=[("Y a-t-il une to-do list avec le minuteur ?", "Oui : le petit post-it « To do » sur le côté de la page ouvre une liste de tâches que l'on coche au fil du travail."),
              ("Ma liste de tâches est-elle enregistrée ?", "Oui, uniquement dans votre navigateur, sur votre appareil. Rien n'est envoyé, il n'y a pas de compte."),
              ("Puis-je utiliser la to-do list avec le chronomètre ?", "Oui, elle apparaît aussi avec le chronomètre et l'horloge."),
              ("Combien de tâches puis-je noter ?", "Jusqu'à 60 tâches, de 80 caractères chacune.")],
         tags=["minuteur avec to do list", "minuteur et liste de tâches", "to do list en ligne", "timer avec to do list", "liste de tâches pomodoro", "minuteur travail", "minuteur productivité"],
         blurb="une liste de tâches à côté du minuteur.", attrs="", app=True, cd=False, hub=False),
]

USAGES += [
    dict(slug='minuteur-plein-ecran', short='Minuteur plein écran',
         title='Minuteur plein écran en ligne : grand, lisible de loin, gratuit',
         desc="Minuteur en plein écran, en très grand, lisible depuis le fond d'une salle : classe, réunion, atelier, salle de sport. Gratuit, sans inscription ni téléchargement.",
         h1='Minuteur en plein écran',
         content='    <p>Un minuteur qui prend tout l\'écran : les chiffres sont énormes, lisibles depuis le fond d\'une salle de classe, d\'une salle de réunion ou d\'un atelier. Réglez la durée, passez en plein écran et laissez le temps défiler.</p>\n\n    <h2>Passer en plein écran</h2>\n    <ol>\n      <li>Tapez la durée dans le champ, par exemple <strong>10</strong> pour dix minutes.</li>\n      <li>Cliquez sur l\'icône plein écran en haut à droite, ou appuyez sur la touche <strong>F</strong>.</li>\n      <li>Lancez avec la barre d\'espace. La touche <strong>Échap</strong> permet de quitter le plein écran.</li>\n    </ol>\n\n    <h2>Pour quels usages ?</h2>\n    <ul>\n      <li><strong>En classe</strong> : projeter le minuteur au tableau pour un exercice chronométré (voir le <a href="/minuteur-classe/">minuteur classe</a>).</li>\n      <li><strong>En réunion</strong> : cadrer les temps de parole (voir le <a href="/minuteur-reunion/">minuteur réunion</a>).</li>\n      <li><strong>Au sport ou à l\'atelier</strong> : un grand compte à rebours que l\'on voit de loin.</li>\n      <li><strong>En visio</strong> : partagez votre écran pour que tout le monde voie le temps qui reste.</li>\n    </ul>\n\n    <h2>Choisir le style</h2>\n    <p>Anneau, traits, chiffres seuls, flip ou horloge : le menu propose plusieurs styles, tous adaptés au plein écran. Le style « Chiffres » est le plus lisible de loin ; l\'« Anneau » montre d\'un coup d\'œil le temps qui reste.</p>',
         faq=[('Comment mettre le minuteur en plein écran ?', "Cliquez sur l'icône plein écran en haut à droite de la page, ou appuyez sur la touche F. Échap permet d'en sortir."),
              ('Le minuteur reste-t-il visible de loin ?', "Oui, les chiffres occupent tout l'écran et le style « Chiffres » est conçu pour être lu depuis le fond d'une salle."),
              ('Puis-je projeter le minuteur avec un vidéoprojecteur ?', "Oui : ouvrez la page sur l'ordinateur relié au projecteur et passez en plein écran."),
              ('Faut-il installer quelque chose ?', 'Non, le minuteur fonctionne directement dans le navigateur, sans inscription ni téléchargement.')],
         tags=['minuteur plein écran', 'minuteur grand écran', 'minuteur géant', 'minuteur en grand', 'minuteur pour vidéoprojecteur', 'minuteur lisible de loin', 'compte à rebours plein écran', 'minuteur projeté en classe'],
         blurb='en très grand, lisible de loin.', attrs="", app=True, cd=False, hub=False),
    dict(slug='minuteur-concentration', short='Minuteur concentration',
         title='Minuteur de concentration : sessions de travail en ligne, gratuit',
         desc='Minuteur pour travailler et rester concentré : sessions de 25, 50 minutes ou plus, pauses, to-do list et suivi du temps de travail. Gratuit, sans inscription.',
         h1='Minuteur de concentration pour travailler',
         content='    <p>Pour travailler sans se disperser, il suffit souvent d\'un minuteur et d\'une tâche à la fois. Fixez une durée, mettez le téléphone de côté et travaillez jusqu\'à la sonnerie : c\'est le principe des sessions de concentration.</p>\n\n    <h2>Quelle durée choisir ?</h2>\n    <ul>\n      <li><strong>25 minutes</strong>, puis 5 minutes de pause : la méthode <a href="/minuteur-pomodoro/">Pomodoro</a>, idéale pour démarrer.</li>\n      <li><strong>50 minutes</strong>, puis 10 minutes de pause : pour les tâches qui demandent de rester longtemps dans le sujet.</li>\n      <li><strong>52 minutes</strong>, puis 17 minutes de pause : un rythme souvent cité par les adeptes de la productivité.</li>\n      <li><strong>90 minutes</strong> de travail profond, puis une vraie pause.</li>\n    </ul>\n\n    <h2>Ce qui aide à rester concentré</h2>\n    <ol>\n      <li>Notez vos tâches dans la <a href="/minuteur-to-do-list/">to-do list</a>, le petit post-it sur le côté.</li>\n      <li>Lancez le minuteur et ne travaillez que sur la première tâche.</li>\n      <li>Utilisez « Poser mon téléphone » dans le menu pour ne pas être tenté de le reprendre.</li>\n      <li>Retrouvez votre <a href="/suivi/">temps de travail</a> du jour, de la semaine et du mois dans le suivi.</li>\n    </ol>\n\n    <h2>Travailler à plusieurs</h2>\n    <p>En couple, entre amis ou à distance, le <a href="/minuteur-partage/">minuteur partagé</a> permet de travailler ensemble sur le même temps, chacun de son côté.</p>',
         faq=[('Quel minuteur utiliser pour se concentrer ?', 'Un minuteur de sessions : 25 minutes avec 5 minutes de pause (Pomodoro), ou 50 minutes avec 10 minutes de pause pour les tâches longues.'),
              ('Comment ne pas se laisser distraire en travaillant ?', "Notez la tâche, lancez le minuteur, posez le téléphone et ne changez pas d'activité avant la sonnerie. Les pensées parasites se notent sur papier pour plus tard."),
              ('Puis-je suivre mon temps de travail ?', "Oui : chaque session terminée s'ajoute à votre suivi, avec un objectif par jour, enregistré sur votre appareil."),
              ('Est-ce gratuit ?', 'Oui, gratuit et sans inscription.')],
         tags=['minuteur concentration', 'minuteur focus', 'minuteur pour travailler', 'minuteur productivité', 'minuteur 50 10', 'minuteur 52 17', 'timer de concentration', 'minuteur de travail en ligne'],
         blurb='sessions de travail, pauses et suivi.', attrs="", app=True, cd=False, hub=False),
    dict(slug='minuteur-visuel', short='Minuteur visuel',
         title='Minuteur visuel pour enfants : voir le temps passer, gratuit',
         desc="Minuteur visuel en ligne : un disque qui se vide pour voir le temps qui reste, sans savoir lire l'heure. Pour enfants, classe, routines et devoirs. Gratuit, sans inscription.",
         h1='Minuteur visuel : voir le temps qui passe',
         content='    <p>Pour un jeune enfant, « encore cinq minutes » ne veut pas dire grand-chose. Un minuteur visuel montre le temps qui reste : le cercle se vide peu à peu, sans avoir besoin de lire les chiffres.</p>\n\n    <h2>Comment l\'utiliser</h2>\n    <ol>\n      <li>Choisissez la durée : 5 minutes pour ranger, 15 pour les devoirs, 20 pour un temps d\'écran…</li>\n      <li>Choisissez le style <strong>Anneau</strong> ou <strong>Traits</strong> dans le menu : la forme se vide à mesure que le temps passe.</li>\n      <li>Placez l\'écran à portée de vue de l\'enfant et appuyez sur Démarrer.</li>\n    </ol>\n\n    <h2>Pour quelles situations ?</h2>\n    <ul>\n      <li><strong>Les routines</strong> : se brosser les dents (voir le <a href="/minuteur-brossage-dents/">minuteur brossage de dents</a>), s\'habiller, ranger.</li>\n      <li><strong>Les devoirs</strong> : des petites sessions avec une fin visible.</li>\n      <li><strong>Les transitions</strong> : prévenir qu\'une activité va se terminer.</li>\n      <li><strong>La classe</strong> : un repère clair pour tous (voir le <a href="/minuteur-enfant/">minuteur enfant</a>).</li>\n    </ul>\n\n    <h2>Pourquoi c\'est pratique</h2>\n    <p>Voir le temps aide à anticiper, parfois mieux qu\'un chiffre. Beaucoup de parents et d\'enseignants utilisent un minuteur visuel pour que les enfants, y compris ceux qui ont besoin de repères, comprennent combien de temps il reste. Cet outil est une aide simple et ne remplace pas un accompagnement adapté.</p>',
         faq=[("Qu'est-ce qu'un minuteur visuel ?", "Un minuteur qui montre le temps qui reste avec une forme qui se vide (un anneau ou des traits), plutôt qu'avec seulement des chiffres."),
              ("Peut-on l'utiliser avec un enfant qui ne sait pas lire l'heure ?", 'Oui : le cercle qui se vide se comprend sans lire les chiffres. Vous pouvez aussi masquer les chiffres en choisissant le style Anneau.'),
              ('Quelle durée choisir pour un enfant ?', "Des durées courtes, de 5 à 15 minutes, avec une fin bien visible. Adaptez selon l'âge et l'activité."),
              ('Est-ce gratuit ?', 'Oui, gratuit, sans inscription ni téléchargement.')],
         tags=['minuteur visuel', 'minuteur visuel enfant', 'minuteur visuel tdah', 'minuteur pour enfants', 'sablier visuel en ligne', 'minuteur disque qui se vide', 'minuteur routine enfant', 'minuteur devoirs'],
         blurb='un disque qui se vide pour voir le temps.', attrs="", app=True, cd=False, hub=False),
    dict(slug='minuteur-sans-inscription', short='Minuteur sans inscription',
         title='Minuteur en ligne sans inscription ni téléchargement, gratuit',
         desc='Minuteur gratuit, sans inscription, sans compte et sans téléchargement : ouvrez la page, réglez la durée et lancez. Chronomètre, compte à rebours et horloge inclus.',
         h1='Minuteur sans inscription, sans téléchargement',
         content='    <p>Pas de compte à créer, pas d\'application à installer, pas d\'adresse e-mail à donner : ouvrez la page, tapez la durée et appuyez sur Démarrer. Le minuteur fonctionne directement dans votre navigateur, sur ordinateur, tablette ou téléphone.</p>\n\n    <h2>Ce que vous avez tout de suite</h2>\n    <ul>\n      <li>Un <a href="/">minuteur</a> avec alarme, titre et plein écran.</li>\n      <li>Un <a href="/chronometre/">chronomètre</a> avec tours et centièmes de seconde.</li>\n      <li>Un <a href="/compte-a-rebours/">compte à rebours</a> jusqu\'à une date, et le <a href="/temps-ecoule/">temps écoulé</a> depuis une date.</li>\n      <li>Une <a href="/horloge/">horloge</a> en plusieurs styles.</li>\n      <li>Une <a href="/minuteur-to-do-list/">to-do list</a> et un <a href="/suivi/">suivi du temps de travail</a>.</li>\n    </ul>\n\n    <h2>Et mes données ?</h2>\n    <p>Rien n\'est demandé et rien n\'est stocké sur un serveur : la durée, le titre, la to-do list et le suivi restent dans votre navigateur, sur votre appareil. Vous pouvez les effacer à tout moment. Pour le détail, consultez la <a href="/confidentialite/">politique de confidentialité</a>.</p>',
         faq=[('Faut-il créer un compte pour utiliser le minuteur ?', 'Non, aucun compte : ouvrez la page et lancez le minuteur.'),
              ('Faut-il télécharger une application ?', "Non, tout fonctionne dans le navigateur. Vous pouvez aussi l'installer comme une application si vous le souhaitez, mais ce n'est pas obligatoire."),
              ('Mes données sont-elles envoyées quelque part ?', 'Non, elles restent dans votre navigateur, sur votre appareil.'),
              ('Le minuteur est-il vraiment gratuit ?', 'Oui, gratuit.')],
         tags=['minuteur sans inscription', 'minuteur sans compte', 'minuteur sans téléchargement', 'minuteur gratuit', 'minuteur en ligne gratuit sans inscription', 'timer gratuit sans compte'],
         blurb='gratuit, sans compte, sans téléchargement.', attrs="", app=True, cd=False, hub=False),
    dict(slug='timer-en-ligne', short='Timer en ligne',
         title='Timer en ligne gratuit : minuteur, compte à rebours et chronomètre',
         desc='Timer en ligne gratuit : réglez la durée, lancez le décompte et soyez prévenu par une alarme. Minuterie, chronomètre et compte à rebours, sans inscription.',
         h1='Timer en ligne gratuit',
         content='    <p>Un timer, ou minuterie, sert à compter un temps et à vous prévenir quand il est écoulé. Celui-ci se règle en quelques secondes : tapez la durée, appuyez sur Démarrer, une alarme sonne à la fin.</p>\n\n    <h2>Les différents timers</h2>\n    <ul>\n      <li><strong>Timer à rebours</strong> (minuterie) : <a href="/">le minuteur</a>, pour cuisiner, réviser ou faire une pause.</li>\n      <li><strong>Timer qui compte vers le haut</strong> : le <a href="/chronometre/">chronomètre</a>, avec tours et centièmes.</li>\n      <li><strong>Timer jusqu\'à une date</strong> : le <a href="/compte-a-rebours/">compte à rebours</a> pour Noël, les vacances ou un examen.</li>\n      <li><strong>Timer en séquence</strong> : le mode avancé enchaîne plusieurs étapes (Pomodoro, Tabata, boxe).</li>\n    </ul>\n\n    <h2>Timer, minuteur, minuterie : quelle différence ?</h2>\n    <p>Dans la vie courante, ces mots désignent à peu près la même chose : un appareil ou un outil qui décompte un temps. « Timer » est le mot anglais, très employé en français ; « minuterie » est plus courant pour un temps réglé d\'avance, par exemple dans la cuisine.</p>\n\n    <h2>Quelques raccourcis</h2>\n    <p>Voir le <a href="/minuteurs/">minuteur par durée</a> : 5, 10, 15, 20, 25, 30 minutes, 1 heure, et bien d\'autres.</p>',
         faq=[("Qu'est-ce qu'un timer en ligne ?", "Un outil qui décompte un temps réglé d'avance et sonne à la fin, directement dans le navigateur."),
              ('Quelle différence entre un timer et un chronomètre ?', 'Le timer compte à rebours depuis une durée choisie ; le chronomètre compte vers le haut à partir de zéro.'),
              ('Comment mettre un timer de 10 minutes ?', 'Tapez 10 dans le champ de durée et appuyez sur Démarrer, ou ouvrez directement la page du minuteur 10 minutes.'),
              ('Le timer est-il gratuit ?', 'Oui, gratuit et sans inscription.')],
         tags=['timer en ligne', 'timer gratuit', 'timer minuterie', 'minuterie en ligne', 'timer en ligne gratuit', 'online timer français', 'timer compte à rebours', 'minuterie gratuite'],
         blurb='minuterie, chrono et compte à rebours.', attrs="", app=True, cd=False, hub=False),
]
