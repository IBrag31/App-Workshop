# Workshop 0.2.0 · Mission 02

La version 0.2.0 prolonge la PWA de la mission 01. Le dépôt ne contient aucun fichier d’import privé. Les tests du dépôt utilisent des données synthétiques.

## Changements

- Garage avec recherche normalisée, filtres cumulables, compteurs, tris réversibles, miniatures et indicateurs financiers. La fiche comporte quatre rubriques et un mode de lecture distinct de l’édition. L’archivage garde le statut précédent et la suppression demande confirmation.
- Identité structurée avec identifiants constructeur. Chronologie des interventions, durées, pièces, fournisseurs, suivi de commande et contrôles modifiables. Les suggestions par famille ne valent pas certification.
- Calcul en centimes, suivi séparé des projets, frais prévisionnels, coûts engagés et ventes réelles. Tableau de bord mensuel et global. La courbe illustrative est réservée à la démonstration.
- Photographies locales encodées en JPEG. Dimension maximale de 1 600 pixels, portée à 2 800 pour les plaques. Miniatures de 220 pixels. Les images font partie du dossier IndexedDB et de la sauvegarde. Les originaux ne sont pas conservés.
- Export et restauration JSON v1, import CSV, JSON plat et XLSX. Prévisualisation, validation de schéma, vérification des images et détection des doublons avant insertion atomique. Aucune écriture avant confirmation. La restauration ne fusionne pas les champs de fiches en conflit.
- Le stockage conserve le nom, les magasins et la version IndexedDB. Les anciens statuts sont adaptés à la lecture. Acquisition devient Acquis. Une ancienne archive sans statut précédent se restaure en Acquis. Les dates absentes ne sont pas reconstituées. Un numéro de révision protège contre les modifications concurrentes.
- L’interface garde la palette, la navigation et les icônes de la première mission. En-têtes et simulateur plus compacts, pied de page avec version et estimation du stockage. Aucune nouvelle infrastructure distante.

## Vérifications avant publication

| Contrôle | Résultat observé |
| --- | --- |
| TypeScript, Vite et Workbox | Compilation réussie et génération du manifeste, du cache et du Service Worker. |
| check.mjs | Navigation des cinq onglets sur 320, 390, 768 et 1 280 px, critères Chromium, périmètre, icônes et rechargement hors connexion validés. |
| garage-test.mjs | Création, modification, recherche, marque, statut, archivage, restauration, suppression, intervention, photo importée puis retirée, export et restauration avec photo, fermeture et réouverture du profil, séparation des modes validés. |
| finance-test.mjs | Centimes, prévisionnel, gain horaire, mois, vente, archivage et ROI validés. |
| Import | CSV confirmé, répétition bloquée, restauration invalide rejetée. Prévisualisations JSON et XLSX vérifiées localement. |
| Recette privée | Import dans un profil temporaire supprimé après test. Montants individuels et indicateurs globaux conformes aux valeurs fournies. Aucune opération sans date dans la vue mensuelle. |
| Mise à jour locale | Création en 0.1.0, remplacement des fichiers par la 0.2.0, fermeture de l’ancien client, activation puis ouverture hors connexion. Identité, statut renommé, intervention prévue et mode réel retrouvés. |
| Console | Aucune erreur JavaScript ou console sur les parcours automatisés de la version finale locale. |

Les tests de navigation, de gestion et de finances sont aussi exécutés avant publication par GitHub Actions. Le README détaille les commandes et la procédure de mise à jour.

## Limites

Tests sur Chromium avec écrans simulés. L’installation Safari, la caméra réelle et les formats photo propres à chaque appareil Apple restent à valider sur matériel. Le sélecteur natif dépend des possibilités du navigateur. Les photos et exports volumineux dépendent de la mémoire et du quota local. La sauvegarde est non chiffrée et sans synchronisation. Les rubriques de stock global, fournisseurs centralisés, base de connaissances et notifications restent préparatoires. Aucun OCR, enrichissement constructeur ou moteur complet de simulation.
