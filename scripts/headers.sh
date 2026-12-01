#!/bin/sh
# Génère le fichier _headers à chaque déploiement.
# Production : tous les en-têtes de headers.production.
# Aperçus (deploy-preview, branches) : mêmes en-têtes SANS l'interdiction d'affichage dans un cadre,
# pour que l'aperçu intégré au tableau de bord Netlify puisse s'afficher.
set -e
if [ "$CONTEXT" = "production" ]; then
  cp headers.production _headers
else
  grep -v 'X-Frame-Options' headers.production | sed "s/; frame-ancestors 'none'//" > _headers
fi
echo "_headers généré (contexte : ${CONTEXT:-inconnu})"
