#!/bin/bash
# Génère toutes les icônes de l'app à partir des sources SVG de assets/logo/.
# Logo validé le 7 déc 2026 : marches pleines qui montent vers la pièce (« le chemin »).
# Lancer depuis la racine du projet : bash scripts/generer-icones.sh  (ImageMagick requis)
set -euo pipefail
IM=$(command -v magick || command -v convert || echo /opt/ImageMagick/bin/convert)
L=assets/logo
rendu() { "$IM" -background none -density 1200 "$1" -resize "${2}x${2}" "$3"; }
centre() { "$IM" -background none -density 1200 "$1" -resize "${2}x${2}" -gravity center -extent "${3}x${3}" "$4"; }

rendu  $L/icone.svg 1024 assets/icon.png                     # iOS : carré plein, iOS arrondit lui-même
centre $L/symbole.svg 600 1024 assets/adaptive-icon.png      # Android : symbole dans la zone sûre, fond = backgroundColor
centre $L/icone-arrondie.svg 600 1024 assets/splash-icon.png # écran de démarrage
centre $L/symbole-blanc.svg 72 96 assets/notification-icon.png # Android : silhouette blanche
rendu  $L/icone-arrondie.svg 48 assets/favicon.png
rendu  $L/icone.svg 180 public/apple-touch-icon.png
rendu  $L/icone.svg 192 public/icon-192.png
rendu  $L/icone.svg 512 public/icon-512.png
echo "Icônes générées."
