# Workshop 0.8.1 · Navigation et interface adaptative

## Audit de la version 0.7.0

Dans le commit 3bc4e47, le document entier défilait. La barre en position fixe était ancrée au bas du viewport de mise en page. Ses parents ne portaient aucune transformation susceptible de déplacer son repère. Le contenu principal réservait forfaitairement 130 px en bas, 135 px pour Simuler. Aucun traitement ne suivait la partie réellement visible lors de la saisie. Les interactions avec les fiches utilisaient directement window.scrollY et window.scrollTo. Le viewport-fit=cover et les marges iOS existaient déjà.

Sur Safari, la zone visible peut varier pendant le mouvement des barres système ou du clavier. La combinaison précédente exposait la barre à un décalage. Le déclencheur WebKit précis du rebond observé par l’utilisateur ne peut pas être confirmé depuis Chromium. La correction élimine la dépendance au défilement du document.

## Mise en œuvre

Le cadre utilise la hauteur dynamique disponible (100dvh avec repli à 100 %). Seul le panneau de contenu défile sur téléphone. La barre occupe sa propre rangée avec la marge basse système. L’espace en bas du contenu laisse passer la partie saillante du Scanner de 56 px. Les retours de fiche et changements de rubrique visent ce même panneau. En saisie, une réduction du viewport visuel supérieure à 100 px à échelle normale sert à détecter le clavier. La barre compacte s’efface temporairement et revient à la fermeture. Ce seuil est une heuristique, notamment pour les claviers flottants.

| Largeur de fenêtre | Navigation par défaut |
| --- | --- |
| Moins de 768 px | Cinq onglets en bas |
| 768 à 1 199 px | Barre latérale réduite, pictogrammes et infobulles |
| 1 200 px et plus | Barre latérale ouverte avec libellés |

Le choix explicite prime sur les deux valeurs par défaut latérales. La clé locale workshop.rail ne modifie ni IndexedDB ni l’export JSON v4. Un changement de largeur conserve la page montée et la saisie. Les fiches, la capture et les éditeurs de pièces et fournisseurs gardent leurs propres contrôles de retour. Le menu latéral utilise les destinations existantes. Finances reste une rubrique de fiche.

Le contenu principal était plafonné à 1 080 px. Les plafonds du Résumé et du Garage passent à 1 510 px, les listes Parts et Fournisseurs à 1 320 px et Analytics à 1 280 px. Les formulaires restent bornés. Les grilles dépendent de la largeur après déduction de la barre. À partir de 920 px utiles, les appareils et commandes se côtoient, les listes peuvent afficher deux colonnes et les graphiques peuvent être juxtaposés.

## Fichiers

- src/main.tsx, src/viewport.ts, src/style.css, src/adaptive.css — navigation partagée, défilement, clavier, préférence locale et grilles.
- src/Dashboard.tsx — regroupement des appareils et commandes.
- src/Parts.tsx, src/Suppliers.tsx — retours et traitement des éditeurs.
- src/Sheet.tsx, src/Simulation.tsx, src/vision/Scanner.tsx — ciblage du panneau défilant.
- src/Transfer.tsx, package.json, package-lock.json — version affichée et métadonnées.
- adaptive-test.mjs, README.md, CHANGELOG.md et RAPPORT-081.md — validation et documentation.

Aucune modification des modèles de calcul, de la structure de stockage, des icônes ou des formats de sauvegarde. Aucun transfert entre appareils. En l’absence de préférence de mode, la présence de dossiers, de stock, de simulations ou du répertoire des fournisseurs empêche une ouverture par défaut en démo.

## Recette sur appareils Apple

1. Exporter une sauvegarde de précaution. Ouvrir Workshop en ligne, fermer toutes les fenêtres de l’application et relancer. Vérifier la version dans les réglages. Ne pas supprimer l’application ni vider les données.
2. Sur iPhone, faire défiler Simuler et le Garage lentement puis rapidement jusqu’aux deux extrémités, y compris avec rebond. Observer la barre et le Scanner. Ouvrir puis fermer le clavier dans le dernier champ. Contrôler le retour de la barre et les zones réservées en portrait et paysage.
3. Sur iPad, garder une recherche ouverte et passer du portrait au paysage puis au multitâche. Tester la barre latérale, le clavier et le trackpad. Passer sous 768 px puis revenir.
4. Sur Mac, utiliser Ajouter au Dock depuis Safari. Essayer une fenêtre étroite, le plein écran, la molette, le trackpad, Tab, Entrée et Échap. Réduire la barre, fermer et rouvrir. Vérifier les marges près des commandes de fenêtre.
5. Sur chaque installation, comparer les chiffres sur la même période et contrôler quelques dossiers et simulations sans les modifier. Relancer hors connexion après une première ouverture en ligne. Safari et une application installée peuvent disposer de stockages séparés.

## Résultats techniques sur données isolées

Compilation TypeScript et Vite réussie, avec 13 ressources précachées. Le module principal atteint 500,48 ko avant compression et 161,90 ko gzip. Vite signale le franchissement de son seuil indicatif de 500 ko. Les avertissements Lucide et Zod de la version précédente subsistent.

Le script adaptive-test.mjs contrôle les cinq destinations principales sous Chromium aux largeurs 375, 390, 430, 767, 768, 1 024, 1 199, 1 200, 1 280, 1 440 et 1 920 px. Il vérifie le passage entre les modes, l’absence de dépassement dans les conteneurs contrôlés, les montants du bilan, le maintien de la recherche Garage, la réduction au clavier et la mémorisation après rechargement. Les déplacements courts et longs ont laissé la barre au même endroit et le Scanner centré à 56 × 56 px. Les derniers éléments des cinq pages sont accessibles sur les largeurs compactes testées. La molette, le toucher émulé et la réduction simulée du viewport visuel ont également été vérifiés. Aucune erreur de console relevée sur ce parcours. L’émulation ne reproduit ni le clavier natif ni le rebond de Safari.

Un serveur de test local a livré successivement les builds de 3bc4e47 et de cette version sur la même origine. Un appareil synthétique avec scan OCR, photographie et dépense a été créé sous 0.7.0. Après activation du nouveau service worker et réouverture hors ligne, le contenu sérialisé du magasin devices et le texte du bilan étaient identiques. Vision, Analytics et Simuler ont pu être rouverts. Ce test n’accède à aucun dossier personnel.

Le premier passage Garage a signalé un sélecteur ambigu entre le nom de la barre latérale et le montant du bilan. Le balisage du titre a été corrigé et le test initial a réussi sans modification de ses assertions.

Les neuf scripts de validation ont réussi sur la version finale.

| Script | Portée |
| --- | --- |
| finance-test.mjs | Calculs financiers |
| check.mjs | Installation Chromium, navigation, ressources et service worker hors connexion |
| adaptive-test.mjs | Dimensions, transitions, clavier simulé, conservation de la sélection et barre latérale |
| garage-test.mjs | Garage, photos, modes, archives, CSV, détection de doublons et sauvegarde invalide |
| analytics-test.mjs | Calculs, périodes, graphiques et restauration hors ligne |
| parts-test.mjs | Pièce liée, capital, réception, installation, remboursement, stock et sauvegarde |
| workflow-test.mjs | Qualité, vente, archivage, correction, annulation et fournisseurs |
| simulation-test.mjs | Calculs, conversion, historique, relance et sauvegarde |
| vision-test.mjs | Caméra simulée, OCR local, Garage, restauration et éviction du cache |
