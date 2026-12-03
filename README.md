# Minuteur (leminuteur.fr)

Minuteur en ligne sobre, gratuit et sans publicité. Site statique : HTML, CSS et JavaScript sans dépendance ni étape de construction. Il suffit de servir le dossier tel quel.

## Fonctions

- **Minuteur** : durée en minutes (virgule pour les secondes), préréglages, 4 styles (anneau, traits, horloge avec heure de fin, chiffres), plein écran, fonds (couleurs, dessins, image importée), son de fin, titre.
- **Mode avancé** : enchaînement d'étapes (Pomodoro, boxe, respiration…), répétitions, sons, notifications, séquences enregistrées, lien de partage.
- **Chronomètre** avec tours.
- **Horloge** : l'heure qu'il est, en plein écran aussi, avec 5 styles (chiffres, anneau des secondes, traits, aiguilles, heure en toutes lettres), secondes et date facultatives. Page dédiée : `/horloge/` (s'ouvre directement en mode horloge, attribut `data-start="horloge"` sur `<body>`) ; lien direct aussi : `/#horloge`.
- **Fenêtre flottante** : Picture-in-Picture de document sur ordinateur, petite vidéo flottante en repli sur téléphone.
- **Mon suivi** (`/suivi/`) : temps travaillé, calendrier sur 26 semaines, séries, export/import. Tout reste dans le navigateur.
- **Poser mon téléphone** (`/focus/`) : le téléphone scanne un QR code et garde une page ouverte ; s'il la quitte, le minuteur se met en pause.
- Pages par durée (`/minuteurs/…`), pages d'information et légales, SEO (sitemaps, données structurées).

## Structure

| Chemin | Rôle |
| --- | --- |
| `index.html` | Accueil : le minuteur puis le texte explicatif |
| `assets/app.js` | Tout le minuteur (une seule fonction englobante) : moteur, mode avancé, chronomètre, fenêtre flottante, suivi, liaison téléphone |
| `assets/app.css`, `assets/pages.css` | Style du minuteur ; style des pages de contenu (suivi, légales…) |
| `assets/theme.js` | Les pages de contenu reprennent le ton clair ou sombre du fond choisi |
| `assets/qr.js` | Générateur de QR code (sans dépendance) |
| `assets/link.js`, `assets/focus.js`, `focus/` | Liaison ordinateur ↔ téléphone via ntfy.sh |
| `assets/suivi.js`, `suivi/` | Page « Mon suivi » |
| `minuteurs/` | Une page par durée + page d'ensemble |
| `horloge/` | Page « Horloge en ligne » (le minuteur, ouvert en mode horloge, avec son texte) |
| `a-propos/`, `contact/`, `confidentialite/`, `mentions-legales/` | Pages d'information |
| `headers.production` | En-têtes de sécurité (Netlify) ; `scripts/headers.sh` en tire le fichier `_headers` à chaque déploiement, sans l'interdiction d'affichage en cadre hors production (pour l'aperçu Netlify) |
| `netlify.toml` | Commande de déploiement (génère `_headers`) |
| `404.html`, `robots.txt`, `sitemap*.xml`, `site.webmanifest` | Erreur, référencement, installation sur téléphone |

## Données enregistrées dans le navigateur (localStorage)

`minuteur-duree`, `minuteur-titre`, `minuteur-style`, `minuteur-style-horloge`, `minuteur-horloge`, `minuteur-fond`, `minuteur-avance`, `minuteur-sequences`, `minuteur-suivi` (historique des sessions : `[date, secondes, titre]`). Le code de liaison du téléphone est dans `sessionStorage` (`minuteur-focus`). Toute nouvelle donnée doit être ajoutée à la politique de confidentialité.

## Mise en ligne

Netlify, depuis ce dépôt : *Add new site → Import from Git*, branche `main`, pas de commande de construction, dossier à publier : la racine (`.`). Chaque envoi sur `main` met le site à jour.

Domaine : `leminuteur.fr` (à acheter chez un registraire), puis *Domain management* dans Netlify. Une fois en ligne, envoyer `sitemap.xml` et `sitemap-durees.xml` à Google Search Console.

La politique de sécurité (`headers.production`) n'autorise que `'self'` et `https://ntfy.sh` (liaison du téléphone). Toute publicité ou mesure d'audience demanderait de la modifier, d'ajouter un bandeau de consentement et de mettre à jour la page de confidentialité.

## Mentions légales

L'éditeur est une personne physique non professionnelle qui reste anonyme (LCEN, art. 6, III, 2) et a communiqué son identité à l'hébergeur. Hébergeur indiqué : o2switch SAS, Chemin des Pardiaux, 63000 Clermont-Ferrand (à vérifier sur leurs propres mentions légales ; si l'hébergeur change, modifier `mentions-legales` et `confidentialite`) (la loi demande aussi un numéro de téléphone, que Netlify ne publie pas). Si le site rapporte de l'argent, d'autres mentions s'ajoutent.

## Retirer les pages par durée

1. Supprimer `minuteurs/` et `sitemap-durees.xml`.
2. Dans `robots.txt`, supprimer les lignes entre `# DUREES:DEBUT` et `# DUREES:FIN`.
3. Dans `index.html`, supprimer le bloc entre `<!-- DUREES:DEBUT -->` et `<!-- DUREES:FIN -->`.
4. Facultatif : dans `assets/pages.css`, supprimer le bloc `DUREES:DEBUT` … `DUREES:FIN`.

Rien d'autre ne dépend de ces pages.

## Limites connues

- Les sons, les notifications et le vrai plein écran n'ont pas été vérifiés à l'oreille ou à l'œil, seulement simulés.
- La liaison du téléphone dépend du service public ntfy.sh. Un téléphone verrouillé avec le bouton de verrouillage est vu comme une sortie de la page. Elle n'a pas encore été essayée sur un vrai téléphone.
- Le suivi reste sur l'appareil et le navigateur utilisés (export/import possibles).
- Le générateur de QR gère les versions 1 à 10 ; les liens de liaison utilisent la version 4.

## Navigation et menu

Le bouton « Menu » en haut à gauche est le seul bouton fixe : il ne change jamais de place ni de nom. Le menu est découpé en trois rubriques :

- **Affichage** : Minuteur, Chronomètre, Horloge (un seul actif). Le minuteur et le chronomètre partagent la page d'accueil (`#chronometre` ouvre directement le chronomètre) ; l'horloge a sa page `/horloge/` avec sa description. « Horloge » ouvre toujours `/horloge/`, « Minuteur » ramène à l'accueil, « Chronomètre » ouvre `/#chronometre` ; les adresses sont calculées depuis l'emplacement de `assets/app.js`, donc identiques quelle que soit la page de départ. Le menu reste ouvert après un choix (et se rouvre tout seul après un changement de page).
- **Réglages du minuteur / du chronomètre / de l'horloge** : seuls les réglages du mode actif sont visibles. Minuteur : Simple ou Avancé, Style, Poser mon téléphone. Chronomètre : Style. Horloge : Style, Secondes, Date.
- **Général** : Fond, Mon suivi, Raccourcis.

Le code est dans la section « Navigation entre les trois affichages » de `assets/app.js` (`modeUi()`).

## Style « Mots » de l'horloge

Grille fixe de 11 × 10 lettres (`HR_ROWS` dans `assets/app.js`) : les mêmes mots s'allument et s'éteignent en fondu (« Il est … heures … », pas de 5 minutes, 4 points dans les coins pour les minutes restantes). La fonction `hrGrid(h, m)` renvoie les cases allumées ; le mode flottant en image (canvas) redessine la même grille.

La fenêtre du mode avancé et la boîte « Poser mon téléphone » prennent la couleur du fond choisi (clair ou sombre).

## Titre du mode, page « Mon suivi », style « Flip »

- Un titre bleu en haut au centre indique l'affichage actif : Minuteur, Chronomètre ou Horloge (`.mode-tag`, simple étiquette, sans action). L'horloge n'a plus de champ « titre ».
- La page « Mon suivi » a le même bouton « Menu » (`assets/menu.js`, `assets/menu.css`, copie du menu du minuteur) ; ses liens mènent aux mêmes pages que partout.
- Style d'horloge « Flip » : cartes à volets heures / minutes (+ secondes en option), chaque carte se retourne au changement (`flipCard` dans `assets/app.js`).

## Options ajoutées (2 décembre)

- **Aiguille des secondes** : case « Aiguille des secondes » du menu, visible quand le style « Horloge » est actif (minuteur ou horloge). Réglage commun, gardé dans `minuteur-aiguille`. Dans l'horloge à aiguilles, la case « Secondes » (chiffres) est masquée.
- **Chronomètre, tour du rond** : menu « Tour du rond » (1, 5, 10, 15, 30 min ou 1 h), gardé dans `minuteur-tour`. La fenêtre flottante suit automatiquement.
- **Mon suivi** : « Cette semaine » (avec flèches pour remonter) puis « Les 12 derniers mois » ; le bloc replié « Autres vues » donne le **mois** (calendrier) et le **jour** (heures + sessions). Données : `localStorage` du navigateur uniquement (`minuteur-suivi`), jamais envoyées.

## Avant le lancement public : indexation bloquée

Le `noindex` a été retiré : les moteurs de recherche peuvent indexer le site. Les pages ont toutes une adresse canonique en `https://leminuteur.fr/…` ; tant que ce domaine n'est pas relié à Netlify, l'adresse `*.netlify.app` n'est donc pas la référence pour Google. Seules `suivi`, `focus` et `404` restent en `noindex` (pages personnelles ou d'erreur).
**Au lancement de `leminuteur.fr`, supprimer cette ligne**, publier, puis envoyer les plans du site à Google Search Console.

## Fonds sur téléphone, menu, suivi (2 décembre, suite)

- **Fonds en écran vertical** : chaque décor a une version portrait (`scenePUri`) — le dessin est placé en bas et sa bande du haut est étirée pour remplir le ciel ; le disque du cadran est plus transparent. Les images importées gardent le recadrage habituel. CSS : fin de `assets/app.css` (`max-aspect-ratio: 1/1`).
- **Menu** : « Changer d'affichage » (choix unique, pastilles rondes) est séparé de la carte « Réglages du … » (bordure bleue à gauche), qui change selon le mode.
- **Mon suivi** : un seul menu de vue (Année, Mois, Jour) à côté du titre ; la vue choisie remplace l'année, sans cadre. Le jour s'affiche en 24 cases d'une heure.


## Hébergement sur o2switch

- `.htaccess` (racine) reprend les en-têtes de `headers.production`, force HTTPS sans « www », déclare la page 404 et masque les fichiers du dépôt (README, scripts…). Netlify l'ignore.
- Envoi manuel : déposer tout le contenu du dépôt (sauf `.git`, `scripts`, `shots`, `README.md`, `netlify.toml`, `headers.production`) dans le dossier du domaine (`public_html` ou celui créé pour `leminuteur.fr`), **sans oublier le fichier `.htaccess`** (fichier caché).
- Envoi automatique : `.github/workflows/o2switch.yml` envoie le site par FTPS à chaque mise à jour de `main`. Pour l'activer sur GitHub (Settings → Secrets and variables → Actions) : secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_DIR`, puis variable `O2SWITCH` = `true`. Créer de préférence un compte FTP dédié dans cPanel.
- Certificat HTTPS : AutoSSL de cPanel, à vérifier une fois le domaine pointé vers o2switch.
