# Mission 01 · Rapport

Création indépendante de Workshop 0.1.0 dans App-Workshop. Dépôt distant configuré pour IBrag31/App-Workshop. GitHub a renvoyé 404 lors du clonage et de la consultation par API. Aucun envoi distant ni changement dans Balance.

## Livraison

Cinq onglets, résumé mensuel avec graphique illustratif, raccourcis et compteurs par statut, recherche et filtres du Garage, création et édition des fiches, neuf statuts, sélection de photo et saisie manuelle, formulaire de simulation et menu Plus. Palette et typographie système, icônes Lucide, zones sûres iOS, manifeste, précache Workbox et ressources 180, 192 et 512 px.

## Vérifications

| Vérification | Résultat |
| --- | --- |
| TypeScript et Vite | Compilation réussie. Vite ignore les directives use client de Lucide dans le bundle navigateur. |
| Chromium, 320, 390, 768 et 1280 px | Cinq onglets actifs à tour de rôle sans débordement horizontal du document. Inspection visuelle du résumé mobile et bureau. |
| IndexedDB | Passage de la démo à une liste vide, ajout et réouverture de la fiche après rechargement hors ligne réussis. |
| Service worker | Enregistrement et rechargement hors connexion réussis sur le build de production. |
| Installation | Aucune erreur de critères Chromium dans un profil normal temporaire. Installation effective et Safari iOS, iPadOS et macOS non testés. |
| Console | Aucune erreur JavaScript ou console sur le parcours automatisé. |
| Logo | Texte et reflet lisibles sans débordement sur le PNG 192 px. |

## Périmètre restant

- Le scanner utilise le sélecteur natif avec demande de caméra sur mobile compatible. Aperçu temporaire uniquement. Pas d’OCR, de sauvegarde photo ni de test matériel de caméra.
- Les sept saisies de simulation sont temporaires. Les cinq résultats attendent la mission 04.
- Seuls les appareils et la préférence de mode sont persistés. Les autres entités disposent de modèles et de magasins. Le texte de l’intervention prévue figure sur la fiche.
- Les finances illustrent le mois courant en démonstration. Les autres mois et les finances réelles sont à zéro en attendant la gestion des transactions.
- Les rubriques de Plus hors choix du mode, les sauvegardes et les notifications sont des écrans d’attente.
