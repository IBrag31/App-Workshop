# Workshop 0.2.2 · Mission 02.2

Base de départ 0.2.1, commit d91af59. Le logo, les règles financières, le tableau de bord, les paramètres PWA et le schéma physique IndexedDB restent inchangés. Aucun import automatique ni remise à zéro.

## Diagnostic et corrections

Sur une fenêtre Chromium de 390 × 844 px, le sélecteur général des boutons de dialogue imposait 44 px aux actions textuelles. Le contenu d’Archiver atteignait 60 px de haut et celui de Supprimer 75 px. Les retours à la ligne forcés aggravaient le problème. La fenêtre mesurait 743 px en Identité et 398 px en Photos. Son en-tête collant partageait le défilement du contenu avec les rubriques.

La fiche utilise désormais le défilement du document, sans fenêtre interne ni navigation principale. L’en-tête et les onglets ont des positions réservées tenant compte de la zone sûre supérieure. La barre d’enregistrement protège la zone inférieure. Les actions textuelles utilisent la largeur du menu, les boutons ronds gardent leur diamètre et les textes longs peuvent revenir à la ligne. Le focus clavier est visible en champagne ou bleu glacier. Le Garage reste monté et masqué pour retrouver l’état des filtres au retour.

## Changements fonctionnels

- Garage compact, chevron circulaire dans la ligne entièrement cliquable, références absentes masquées et montants adaptés au statut. Les gains sont signés en vert, les pertes en rouge. L’archivage conserve les données de vente.
- Identité en cartes, codes spécifiques facultatifs sans transformation du texte historique, scanner annoncé sans OCR.
- Carnet de réparation avec édition directe, chronologie, pièces, modèles de contrôle, progression et avertissement relatif à la sécurité. Les prix de pièces ne créent aucune dépense implicite.
- Finances avec répartition des frais réels, désignation des dépenses, durée cumulée et correction manuelle, indicateurs de revente et saisie de vente confirmée. Les catégories mixtes ne sont pas artificiellement ventilées.
- Galerie par catégories, photographie principale, reclassement, import de fichier, capture native et suppression confirmée. La catégorie historique Panne est présentée comme Avant réparation. Le format JPEG, les miniatures et la définition supérieure des plaques sont conservés.
- Conservation du magasin devices et du format de sauvegarde v1. Le bloc des identifiants, le prix indicatif et le libellé de dépense sont facultatifs. Les anciennes sauvegardes restent acceptées.

## Contrôles automatisés reproductibles

| Commande | Résultats avant publication |
| --- | --- |
| npm run build | TypeScript, Vite et précache Workbox réussis. Avertissements de compilation non bloquants des bibliothèques Lucide et Zod. |
| node finance-test.mjs | Centimes, prévisions, acquisition, temps, coûts, ROI et vente archivée conformes. |
| node check.mjs | Navigation, affichage, manifeste, périmètre, installation Chromium, accès hors ligne, réouverture et contrôle des erreurs console réussis. |
| node garage-test.mjs | Création, modification, filtres, intervention, pièce, contrôles, dépense, photo, retour, archivage, restauration, suppression confirmée, sauvegarde avec photo, persistance, changement de mode, doublons, statut et vente après rechargement réussis. |

## Vérifications complémentaires en navigateur local

- Profils Chromium temporaires et isolés. Aucune opération destructive sur un appareil utilisateur. Les quatre rubriques ont été capturées aux largeurs 320, 375, 390, 402, 768 et 1 280 px CSS. Inspection des captures, mesure du débordement horizontal et contrôle de la séparation en-tête et rubriques après défilement. Aucun chevauchement détecté. Retour à la position initiale dans une liste de 18 appareils, dernière ligne accessible au-dessus de la barre principale.
- Édition aux mêmes largeurs avec nom long. Vérification des champs E-Nr et FD, reclassement d’image, changement de photo principale, réouverture après actualisation, modification et retrait de lignes, refus de suppression et d’abandon. Les deux annulations conservent le dossier.
- Mise à jour locale de la version 0.2.1 vers 0.2.2 sur la même origine. Comparaison intégrale de cinq dossiers synthétiques avant et après activation et redémarrage hors connexion. Données identiques. Ancienne sauvegarde reconnue avec doublons bloqués.
- Le jeu de référence privé a été contrôlé en mémoire sans import dans IndexedDB. Les huit indicateurs correspondent aux références de la mission. Aucun fichier privé, montant historique ni capture réelle inclus dans le dépôt. Les dossiers présents sur les appareils de l’utilisateur n’ont pas été lus ni modifiés.

## Vérifications restant sur matériel

Sur un véritable iPhone, vérifier le rendu des zones sûres en portrait et paysage, le clavier décimal français, les sélecteurs natifs de date, la capture caméra, le décodage HEIC, le changement de version depuis l’icône et le lancement en mode avion. Le test Chromium ne reproduit pas ces comportements spécifiques à Safari et iOS. Conserver une sauvegarde externe avant toute manipulation du stockage.
