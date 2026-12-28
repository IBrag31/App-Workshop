# Workshop Vision 0.3.1

Base de départ vérifiée sur main au commit 8ffe630 (0.2.2). Aucun changement du logo, des règles financières ou de la version IndexedDB. Aucune réimportation. Les essais utilisent exclusivement des profils temporaires Chromium et des images synthétiques.

## Architecture et confidentialité

- Camera utilise MediaDevices sur demande, avec préférence arrière 4K, mise au point continue et éclairage selon les capacités annoncées. La résolution effective dépend du navigateur. Les entrées fichier et capture native restent disponibles.
- Editor et image utilisent Canvas. Rotation droite ou fine, sélection manuelle, zoom, redimensionnement limité à 2 300 px, gris, contraste et filtrage du bruit. Si le texte est vide ou la confiance inférieure à 78, une seconde passe binaire en texte dispersé complète la lecture par bloc. La sélection tient compte de la confiance et de la longueur.
- engine pilote le protocole du Worker Tesseract.js 7.0.0, WASM LSTM sans exigence SIMD. Le mode multilingue active anglais, français et allemand. Les dictionnaires de fréquence et de langue sont désactivés pour limiter les substitutions. Un seul traitement, interruption par terminaison du worker, réutilisation à langue constante et arrêt après 60 s au repos. Revalider le protocole lors des mises à jour.
- scan.ts expose le schéma v1. Chaque lecture conserve UUID, dossier, date ISO, état, moteur, durée, langue, original via la photo parente, paramètres de transformation, textes brut et corrigé, lignes, caractères, scores et rectangles en pixels de l’image traitée. Le bitmap traité reste temporaire. Les photos identiques du même dossier sont réutilisées. Le tableau scans est facultatif dans la sauvegarde v1. Aucune interprétation constructeur ou recherche externe.
- prebuild et predev copient depuis npm les fichiers sous vision/v7-1 et produisent le manifeste SHA-256. Hors précache de démarrage, cache dédié workshop-vision-v7-1 contrôlé par le Service Worker de production. Vérification des empreintes à l’installation, présence des cinq clés au retour et avant analyse. Changer les versions du chemin et du cache ensemble si les fichiers évoluent. Tester hors ligne sur le build de production. Aucune photo envoyée au serveur.

## Mesures

Ressources installées en cinq requêtes, 9 001 172 octets de contenu hors en-têtes et compression HTTP éventuelle. Worker 111 307, cœur WASM intégré 3 896 484, anglais 2 952 873, français 707 406, allemand 1 333 102. Les modèles best_int sont compressés gzip sous extension traineddata pour préserver les octets vérifiés. La mémoire de travail est supérieure au volume téléchargé.

Après fermeture et relance hors réseau, durée entre validation et résultat dans Chromium Linux. Une lecture par cas sur toile 1 250 × 520, comparaison exacte de la référence dans le texte brut. Ces chiffres ne prédisent ni la vitesse iPhone ni la fidélité sur des plaques réelles.

| Plaque test | Référence | Durée (s) | Confiance | Exacte |
|---|---|---:|---:|---|
| Siemens | WM12E181FF/10 | 3,51 | 91 % | oui |
| Bosch | WTH85290FF/04 | 3,49 | 89 % | oui |
| Samsung | TEST-A47.2 | 3,63 | 90 % | oui |
| LG | TEST-K82/15 | 3,04 | 89 % | oui |
| Electrolux | TEST-F37.3 | 2,95 | 89 % | oui |
| Whirlpool | TEST-W24/05 | 3,46 | 90 % | oui |
| Hisense | TEST-H93.7 | 3,04 | 91 % | oui |
| Miele | TEST-M56/02 | 3,64 | 91 % | oui |
| Siemens flou 4 px | même référence | 4,02 | 81 % | oui |
| Siemens incliné 6° | même référence | 3,61 | 89 % | oui |
| Siemens reflet | même référence | 4,86 | 83 % | non |

Les essais monolingues Siemens et Miele en allemand, Bosch en français et Samsung en anglais ont retrouvé 4 références sur 4 en 1,38 à 2,97 s. Le multilingue reste proposé par défaut pour les plaques mixtes. Le reflet masque des caractères malgré un score élevé. Refaire la photo en lumière diffuse et contrôler visuellement même les lignes non signalées.

## Contrôles reproductibles

Essai de mise à jour sur serveur local à origine constante. Création d’un dossier en 0.2.2, remplacement du build, mise à jour du Service Worker, fermeture puis réouverture hors ligne. Dossier retrouvé dans le Garage et Workshop Vision accessible.

Avec le serveur de prévisualisation du README, exécuter les commandes suivantes.

- npm run build et node finance-test.mjs pour TypeScript, Vite, Workbox et les règles financières.
- node check.mjs et node garage-test.mjs pour navigation, PWA, Garage, photos, modes et restauration.
- node vision-test.mjs pour installation à la demande, réouverture hors ligne, caméra Chromium virtuelle refusée puis autorisée selon le scénario, capture, rotation, zoom, aperçu, annulation, import, OCR, correction, création explicite, nouvelle analyse depuis la fiche, référence conservée, deux lectures sur une photo, actualisation, export, suppression et restauration dans le profil jetable, éviction du cache, requêtes et console.
- BENCH=1 node vision-test.mjs pour reproduire le tableau et les comparaisons. SHOTS=../Vision permet les captures à 390 px avec la barre fixe positionnée en pied de capture longue.

À vérifier sur iPhone et iPad physiques dans Safari et depuis l’icône installée en mode avion avec des plaques réelles. Contrôler notamment autofocus, torche, orientation, HEIC, pression mémoire sur les grandes photos, comportement du presse-papiers et éviction iOS. Aucun essai sur les dossiers privés de l’utilisateur.

## Licences

[Tesseract.js](https://github.com/naptha/tesseract.js) et [tesseract.js-core](https://github.com/naptha/tesseract.js-core) 7.0.0 sous Apache-2.0. Les textes et mentions du worker sont distribués avec les ressources. Paquets npm @tesseract.js-data eng, fra et deu 1.0.0 sous MIT (Balearica et contributeurs, [distribution](https://github.com/naptha/tessdata)). Seuls les [modèles Tesseract](https://github.com/tesseract-ocr/tessdata_best) sous Apache-2.0 sont copiés.
