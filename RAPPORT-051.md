# Workshop Parts · Mission 05.1

Version 0.5.1 choisie pour correspondre au numéro de mission. La branche main du dépôt IBrag31/App-Workshop a été vérifiée avant modification au commit 0263c84 de la 0.3.2. Aucun changement de Vision, du logo ou du dépôt Balance. Aucun nouvel abonnement ni service distant.

## Fonctionnalités et fichiers

| Fichier | Modification |
|---|---|
| src/Parts.tsx | Tableau de bord, recherche, filtres, formulaire, fournisseurs, liens, réception et justificatifs |
| src/parts.css | Mise en page responsive, zones de sécurité héritées du shell et actions persistantes en bas du formulaire |
| src/main.tsx | Accès depuis Résumé et Plus, isolation de la démo, rafraîchissement du Garage |
| src/Sheet.tsx | Accès depuis Réparation, ajout ou association, protection des dépenses liées et journal financier |
| src/model.ts | Identifiants, schémas de validation, huit états, coût et remboursement en centimes |
| src/data.ts | Adaptation en lecture des anciens appareils et de leurs pièces |
| src/partsStore.ts | Écriture atomique, concurrence, historique, cohérence des liens et suggestions de statut |
| src/Transfer.tsx | Sauvegarde v2, lecture v1 et v2, contrôles avant restauration, affichage de version |
| package.json et package-lock.json | Numéro de version, sans nouvelle dépendance |
| parts-test.mjs | Scénario Chromium reproductible avec données synthétiques par défaut |
| README.md et CHANGELOG.md | Utilisation, règles financières, limites et mises à jour |

Les cartes comptent les fiches par état, indépendamment de la quantité. Commandées regroupe les commandes et expéditions, y compris les réceptions partielles. Les autres états restent accessibles par le sélecteur. Les dates métier ne sont pas remplies arbitrairement. Les enregistrements sont horodatés au moment où ils sont validés dans Workshop.

Le passage en attente est proposé à la commande ou à l’expédition. Le retour en réparation est proposé lorsque toutes les pièces non annulées et non retournées sont disponibles. Ces changements nécessitent une confirmation. Les ventes, archives et acquisitions envisagées sont exclues des propositions. L’installation exige une confirmation.

## Stockage et finances

La base workshop reste en version IndexedDB 1. Les pièces affectées restent dans devices, rattachées à leur appareil par inclusion. Les autres sont dans le magasin parts déjà présent. Lors d’un transfert, les appareils et le stock sont écrits ensemble après vérification des révisions. Une pièce n’est présente qu’à un emplacement. La version précédente n’utilisait pas le magasin parts pour ses lignes de réparation.

Les anciennes lignes reçoivent des identifiants déterministes à partir du dossier et de leur position initiale. Les anciennes valeurs Nécessaire et Reçue deviennent À commander et Réceptionnée. Les nouveaux identifiants sont des UUID. Les lignes adaptées sont persistées lors du prochain enregistrement, sans réécriture généralisée au lancement. Les anciennes lignes restent sans liaison financière présumée. La restauration v2 valide les identifiants et les relations et ajoute uniquement les dossiers absents. Aucune fusion automatique de versions divergentes d’un même dossier.

Les formules existantes finance et balance lisent toujours les seules dépenses des appareils. Le total de commande représente la quantité multipliée par le prix unitaire plus les frais renseignés, ou un total global si la ventilation est inconnue. Le lien pointe vers une seule ligne de dépense. Le montant net et la nature de cette ligne ne changent qu’après validation. Les variations restent historisées dans la pièce et les changements financiers dans la dépense. Un remboursement réduit le montant de la ligne à sa date d’origine. Ce modèle ne crée pas de flux de trésorerie séparé à la date du remboursement.

Le cache de l’application est régénéré par Vite et Workbox à partir des ressources de production et de leurs empreintes. Le cache OCR dédié est réutilisé. Ne pas supprimer l’application pour la mettre à jour.

## Contrôles effectués

- Compilation de production réussie. TypeScript, vite build et génération du Service Worker, 12 entrées précachées. Les avertissements de Rollup concernent des annotations de dépendances.
- node finance-test.mjs, node check.mjs et node garage-test.mjs réussis. Calculs, navigation, persistance, photos, modes, restauration et rejets d’import invalides.
- node parts-test.mjs réussi avec un profil Chromium jetable puis un profil vierge pour la restauration. Création, modification par saisie décimale, recherche, compteur et filtre des commandes, association, réception partielle puis complète de plusieurs pièces, installation, conversion de prévision, changement de prix, retour, remboursement et annulation. Validation du refus de suppression puis de la suppression confirmée. Aucune erreur console relevée.
- Contrôle du lien après dissociation et retour au stock. Une tentative de recréation de la ligne existante est refusée. La réassociation à la ligne originale conserve les totaux. La validation rejette deux pièces liées à la même dépense. Une commande sur une vente ou une archive ne modifie pas son statut.
- Essai complémentaire hors réseau sur une copie locale du jeu historique fourni. Le capital engagé, le nombre de ventes et le bénéfice sont restés conformes aux références communiquées. Aucun fichier privé ni montant historique du client inclus dans le dépôt. Aucune modification du stockage du téléphone.
- Fermeture et relance hors réseau, contrôle des données, export avec photo et justificatif PDF de test, restauration v2 et reprise d’une ancienne ligne v1. Essai de mise à jour à origine constante depuis un build 0.3.2. Après activation du Service Worker et réouverture hors ligne, l’enregistrement brut est identique, la pièce ancienne est lisible et le scan, la photo, le texte corrigé et le moteur OCR sont conservés.
- node vision-test.mjs réussi avec caméra virtuelle, OCR local, redressement, lecture approfondie, correction, association, export, restauration et détection de cache manquant.
- Contrôle du débordement horizontal du tableau et du formulaire à 320, 375, 390, 402, 768 et 1 366 px CSS dans Chromium. Inspection visuelle des captures à 390 px. Le pied fixe est déplacé en fin de page pour la capture longue.

## Limites et validation physique

Vérifier sur iPhone dans Safari et la PWA installée le clavier décimal, les sélecteurs de dates, les suggestions fournisseur, la photothèque, le téléchargement du justificatif, les zones de sécurité et le mode avion. Le stockage et les exports restent locaux et non chiffrés. Une photo et un justificatif par fiche sont conservés sans compression supplémentaire. Les pièces enregistrées en stock restent hors capital des appareils. Une ligne ne peut couvrir plusieurs références distinctes et un lot ne peut être réparti sur plusieurs appareils sans ventilation manuelle. L’application ne consulte aucun fournisseur ou transporteur automatiquement. Les missions 05.2 et 05.3 restent en attente.
