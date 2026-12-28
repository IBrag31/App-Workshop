# Workshop Vision 0.3.2 — Mission 03.1.1

Départ vérifié sur la version 0.3.1 publiée, commit 540d441. Tesseract.js 7 et les trois modèles locaux sont inchangés. Aucun service supplémentaire, aucun changement de base ou du logo. Les 9 001 172 octets de ressources OCR restent installés si le cache est complet.

## Prise de vue et cadrage

- Aperçu vidéo plein écran avec masque, cadre champagne, fermeture, saisie manuelle et import. Les commandes de zoom matériel et de torche dépendent des capacités déclarées par le navigateur. Les contraintes demandent la caméra arrière, une résolution idéale de 3 840 × 2 160 et la mise au point continue lorsque possible. La résolution effective est celle du flux. Le JPEG de capture conserve tout le champ vidéo. Un fichier importé reste intact.
- Le cadre tient compte du remplissage centré de la vidéo. Son inverse initialise la sélection dans la photo. Un test a révélé que remettre le flux à zéro avant le calcul pouvait produire des coordonnées infinies. La conversion utilise désormais les dimensions du canvas capturé.
- Les quatre coins délimitent un quadrilatère convexe. La correction de perspective utilise une homographie et une interpolation bilinéaire. Le zoom resserre la région sur le plan redressé. Le même calcul sert à la prévisualisation et à la lecture. Le redressement automatique sur demande compare la concentration des contours sur des lignes inclinées par pas de 0,5° entre −15° et +15°. Il peut être trompé par une bordure ou un motif. Vérifier la prévisualisation.
- La copie de travail conserve jusqu’à 3 400 px sur le grand côté, au lieu de 2 300 précédemment. L’agrandissement avant lecture est limité à ×2, celui des lignes ciblées à ×3. Les limites réduisent la pression mémoire sur mobile.

## Décisions OCR

La première lecture conserve le filtrage léger, le contraste par quantiles et le mode bloc de texte PSM 6. Une sortie très courte, une faible confiance, une forte dispersion de luminance, une ligne technique incertaine ou l’absence de séquence alphanumérique déclenchent une seconde lecture. Elle utilise un seuil local glissant et le mode zones dispersées PSM 11. Le choix compare la couverture des lignes, les scores de lignes, les fragments alphanumériques, les suffixes et les incertitudes. La confiance affichée reste celle de Tesseract pour la lecture complète retenue.

Améliorer la lecture réutilise les passes complètes déjà obtenues. Il complète la comparaison avec la région en couleur et la version binaire, puis relit jusqu’à deux lignes en mode PSM 7 avec alphabet restreint. Si les positions le permettent, PSM 8 propose une hypothèse chiffrée pour la zone après la barre oblique. Les variantes ciblées restent séparées de la lecture intégrale. Aucune substitution automatique, aucun décodage constructeur. Le cas d’un suffixe non numérique nécessite une vérification visuelle.

Le texte édité est conservé pendant l’approfondissement. Les détails de passes et les coordonnées des coins sont facultatifs dans le schéma de sauvegarde existant. L’image originale reste associée à la fiche. Aucune migration IndexedDB. Les profils de test n’accèdent pas aux dossiers personnels.

## Protocole comparatif

La photo réelle du premier essai Bosch était absente des ressources de travail. Les valeurs 57 % et 3,37 s communiquées par l’utilisateur ne sont donc pas comparées aux performances synthétiques. Aucun résultat de ce rapport ne valide la lecture du FD ou du type de cette plaque réelle.

Chromium Linux en profil jetable après installation puis fermeture et relance hors réseau. Les deux builds reçoivent les mêmes images Canvas de 1 250 × 520 px, sans numéro de série. Les références testées incluent WM12E181FF/10 et WTH85290FF/04. Au lot de huit marques s’ajoutent le flou de 4 px, l’inclinaison de 6°, le reflet, l’ombre graduelle et le texte de 17 px. Les dégradations réutilisent des références, donc les observations ne sont pas indépendantes.

Une référence est comptée exacte si sa chaîne entière, casse et ponctuation comprises, figure dans la lecture avant correction. Pour les caractères, on mesure la distance de Levenshtein minimale entre la référence et une sous-chaîne du texte. Le taux de proximité vaut 1 moins le total des distances divisé par le nombre total de caractères attendus. C’est une mesure optimiste, car une sous-chaîne peut se trouver ailleurs sur la plaque. La durée va du clic sur Valider à l’affichage du résultat, sans le téléchargement. Les mesures unitaires fluctuent avec la charge. La confiance OCR mesure toute la page.

## Lecture standard

Le lot est passé de **11 à 13 références exactes sur 15**. Les huit plaques nettes restent exactes. Sur 180 caractères attendus, la distance cumulée passe de 25 à 3, soit une proximité de 86,11 % puis 98,33 %. La confiance moyenne reste de 88 %. Médiane de 3,51 puis 3,59 s. Moyenne de 3,84 puis 4,47 s. Le seuil indicatif de 5 s est respecté dans 12 puis 11 cas. Les lectures supplémentaires ont un coût.

Le tableau donne les écarts en caractères, le score de page et le temps par image. La série 0.3.2 inclut un nouvel essai du cas ombré après ajout du déclenchement par dispersion de luminance. Cette image donnait encore quatre écarts avant ce changement. Les autres valeurs proviennent de la série précédente sur la même branche. Les deux mesures ne constituent pas une estimation statistique des performances sur mobile.

| Plaque synthétique | Écarts 031 → 032 | Confiance 031 → 032 | Secondes 031 → 032 |
|---|---:|---:|---:|
| Siemens net | 0 → 0 | 91 → 91 % | 3,65 → 3,48 |
| Bosch net | 0 → 0 | 89 → 89 % | 3,43 → 3,59 |
| Samsung net | 0 → 0 | 90 → 90 % | 5,29 → 3,54 |
| LG net | 0 → 0 | 89 → 89 % | 3,14 → 2,94 |
| Electrolux net | 0 → 0 | 89 → 89 % | 3,54 → 3,49 |
| Whirlpool net | 0 → 0 | 90 → 90 % | 3,45 → 3,56 |
| Hisense net | 0 → 0 | 91 → 91 % | 3,46 → 3,87 |
| Miele net | 0 → 0 | 91 → 91 % | 3,62 → 3,52 |
| Siemens flou | 0 → 0 | 81 → 81 % | 5,06 → 5,25 |
| Siemens incliné | 0 → 0 | 89 → 89 % | 3,51 → 3,48 |
| Siemens reflet | 7 → 1 | 83 → 89 % | 3,52 → 7,27 |
| Bosch petit | 12 → 0 | 93 → 90 % | 3,17 → 4,32 |
| Bosch ombre | 4 → 0 | 91 → 88 % | 2,08 → 6,58 |
| Bosch flou | 2 → 2 | 77 → 77 % | 7,61 → 7,52 |
| Bosch incliné | 0 → 0 | 86 → 86 % | 3,07 → 4,61 |

## Analyse approfondie sur les cinq images Bosch synthétiques

Série distincte sur le build final, avec charge variable de l’environnement. La durée supplémentaire vient du chronomètre interne. Le cumul côté navigateur comprend le premier clic et le second déclenchement automatisé. Le résultat exact ou erroné concerne la référence dans le texte complet proposé, indépendamment des hypothèses affichées à part.

| Image | Première lecture | Supplément | Cumul | Confiance avant → après | Exacte après |
|---|---:|---:|---:|---:|---|
| Nette | 7,17 s | 9,89 s | 17,64 s | 89 → 92 % | oui |
| Petite police | 8,68 s | 5,64 s | 14,90 s | 90 → 90 % | oui |
| Ombre | 6,58 s | 3,66 s | 10,59 s | 88 → 88 % | oui |
| Flou | 8,31 s | 6,11 s | 14,67 s | 77 → 77 % | non |
| Inclinaison | 3,06 s | 3,11 s | 6,67 s | 86 → 91 % | oui |

Quatre références complètes sur cinq avant et après approfondissement, deux écarts sur 65 caractères. Aucune amélioration démontrée du nombre de références exactes par cette action seule. Elle donne des alternatives à vérifier. La charge explique en partie les temps variables, notamment lorsque d’autres tests tournent. Une lecture cumulée a dépassé 15 secondes. Reprendre la photo en lumière diffuse si la zone est masquée ou floue. Contrôler les suffixes même avec un score élevé.

## Vérifications

- Compilation TypeScript, Vite et génération Workbox. Tests financiers, navigation, Garage, import et restauration réussis.
- Chromium avec caméra virtuelle autorisée ou refusée. Mode immersif aux dimensions 320 × 568, 844 × 390, 768 × 1 024, 1 280 × 720 et 390 × 844. Déclencheur centré et accessible, navigation masquée. Conversion du cadre vers la sélection vérifiée à 390 × 844, arrêt de la piste après capture.
- Import hors ligne, déplacement indépendant d’un coin, prévisualisation, rotation, zoom, annulation et remise à zéro. Le redressement automatique a mesuré −6° sur une image inclinée de +6°.
- Lecture, agrandissement de l’original, correction, approfondissement, création et nouvelle association à la fiche, persistance après actualisation, original unique pour deux lectures, export et restauration JSON. Vérification des erreurs console et des requêtes dans le profil isolé.
- Mise à jour locale à origine constante depuis le build 0.3.1 avec une fiche, un PNG et une correction. Après activation du nouveau Service Worker et réouverture hors ligne, comparaison identique des enregistrements IndexedDB sérialisés. Moteur prêt sans réinstallation. Éviction du cache OCR détectée séparément.
- Utiliser le serveur de production local du README et lancer `node vision-test.mjs`, `BENCH=1 node vision-test.mjs` ou `BENCH=1 DEEP=1 node vision-test.mjs`. WORKSHOP_ORIGIN permet de changer de serveur pour comparer les versions. SHOTS indique le répertoire des captures. Les captures longues repositionnent la navigation en pied de page. La vidéo de test provient de la caméra virtuelle de Chromium.
- Validation restante sur la PWA de l’iPhone 17 Pro avec les plaques physiques. Contrôler le cadrage en rotation, les zones de sécurité, la torche, le zoom matériel, la netteté, le mode avion, les temps et les identifiants lus. La mission Identify reste en attente.
