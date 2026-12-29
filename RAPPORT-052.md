# Workshop 0.5.2 · Smart Workflow

## Architecture et décisions

La version de départ 0.5.1 enregistre dans IndexedDB chaque appareil avec ses interventions, ses pièces associées et ses dépenses en centimes. Le magasin parts contient les pièces indépendantes. Les dépenses liées par expenseId restent la source du coût. Le prix d’une fiche pièce ne s’ajoute jamais une deuxième fois au bilan de l’appareil.

- **model.ts, data.ts** ajoutent le suivi flow version 1 à la lecture. Aucun changement de version physique de la base ni réécriture au démarrage. Les interventions anciennes sans identifiant reçoivent une clé stable à partir de la fiche et de leur position initiale. Les identifiants présents sont conservés.
- **Sheet.tsx, Workflow.tsx, Investment.tsx** réunissent la proposition qualité, les alertes, le récapitulatif et le journal. Clôturer, corriger ou annuler écrit le dossier avec ses frais, son historique et son statut dans une même transaction. Les indicateurs dérivent de la fiche. Une modification remplace le montant courant et conserve une trace du précédent. Les frais supplémentaires suivent le mois de vente. Ne pas ressaisir ceux déjà enregistrés comme dépenses.
- **Dashboard.tsx, Garage.tsx** partagent les prédicats d’activité et d’attente. Le filtre Vendu suit la date réelle, y compris pour les ventes archivées. Les ventes historiques sans date restent au bilan global. Une estimation ne déclenche aucune vente.
- **Parts.tsx, partsStore.ts** maintiennent ensemble le stock, les fiches concernées, les liens financiers et les événements. La transaction contrôle les révisions pour refuser une écriture concurrente obsolète. La réservation concerne une fiche pièce entière. Ventiler les lots à répartir sur plusieurs appareils.
- **Suppliers.tsx, suppliers.ts, main.tsx, workflow.css** ajoutent le répertoire au menu Plus et harmonisent les écrans. Les dépenses fournisseur proviennent des fiches pièces réelles nettes de remboursement, y compris le stock. Les commandes ayant le même numéro chez un fournisseur sont regroupées pour les compteurs. Sans numéro, chaque fiche compte séparément. Le délai utilise les dates de commande et de réception complètes disponibles. La recherche est assistée par copie de référence et ouverture volontaire du site. Aucun appel de recherche automatique.
- **Transfer.tsx** exporte le JSON v3 et accepte aussi les versions 1 et 2. La restauration additive écrit dossiers, stock et répertoire dans une transaction. Elle ne sert pas à écraser une fiche divergente. Conserver un export séparé avant chaque mise à jour.
- **package.json, package-lock.json** passent à 0.5.2. Vite génère les empreintes des ressources et le service worker. Le cache OCR et le logo sont conservés. Le déploiement suit le workflow Workshop Pages sur main.

## Migration et limites

L’ancien statut d’attente reprend le dernier statut de travail connu. En l’absence de preuve, la fiche demande une confirmation du statut. Une attente ancienne sans pièce bloquante est conservée comme attente manuelle à revoir. La migration est réexécutable et ne crée pas d’événements datés fictifs. L’historique des statuts antérieurs subsiste. Les événements détaillés portent sur les nouveaux changements. Aucun rattrapage des interventions passées n’est inventé.

La disponibilité hors ligne dépend de la première mise en cache. iOS peut évincer du stockage local. Les liens fournisseurs nécessitent une connexion. La validation qualité interne ne vaut pas certification.

## Contrôles reproductibles

Utiliser Node 24, npm ci, npm run build puis npm run preview et des profils Chromium jetables. WORKSHOP_ORIGIN permet de changer l’origine. CHROMIUM indique le chemin du navigateur.

| Programme | Couverture |
| --- | --- |
| finance-test.mjs | Calculs financiers historiques et mensuels |
| check.mjs | Application, navigation et mode hors connexion |
| garage-test.mjs | Garage, modes, photos, import et restauration |
| parts-test.mjs | Liens de dépenses, réception fractionnée, remboursement, installation, suppression et persistance |
| vision-test.mjs | Vision, OCR local, Garage et cache |
| workflow-test.mjs | Migration répétée, statut inconnu, attente automatique et manuelle, réservation, annulation de pièce, qualité, vente, perte, frais, mois corrigé, annulation, fournisseurs, export et relance hors ligne |

Le test de coordination mesure le débordement horizontal du document sur le Résumé, la vente et le fournisseur à 320, 375, 390, 402, 768 et 1280 pixels CSS. Ce contrôle ne reproduit ni Safari ni un écran physique. En complément, un serveur local a servi successivement les builds 0.5.1 et 0.5.2 sur la même origine. Après activation du nouveau worker et fermeture de la page, la réouverture hors ligne a conservé le contenu IndexedDB du dossier témoin, sa photographie, son texte OCR et la disponibilité du moteur.

## Parcours manuel iPhone et Mac

1. Exporter le JSON depuis l’icône habituelle et vérifier le fichier dans Fichiers. Ouvrir en ligne, fermer les fenêtres Workshop et relancer sans désinstallation. Vérifier 0.5.2 dans Plus, les anciennes photos, les documents et les soldes.
2. Pour les manipulations suivantes, utiliser un profil de test séparé et un appareil fictif. Lier une pièce commandée à une dépense existante. Vérifier les deux cartes d’activité et le retour depuis le Garage.
3. Réceptionner une partie puis le solde. Contrôler que le capital ne change pas. Vérifier la réservation, la case d’attente manuelle et les délais fournisseur.
4. Valider les contrôles, lire les avertissements, accepter la proposition puis ouvrir Finances. Vérifier le clavier, le défilement du récapitulatif jusqu’à Annuler, la fermeture et la lisibilité en paysage et portrait.
5. Clôturer, changer le mois de vente, puis annuler. Vérifier le journal, le statut rétabli et le bilan. Contrôler la barre d’accueil, les marges autour de la caméra frontale et les zones tactiles.
6. Fermer puis rouvrir en mode avion. Vérifier la persistance, tester Vision si le moteur était installé et restaurer l’export dans un autre profil vide. Sur Mac, répéter dans Safari et depuis le Dock avec clavier et pointeur.

Aucune validation physique iPhone ou Mac n’est revendiquée.

## Résultat avant publication

La compilation TypeScript et Vite et les six programmes du tableau ont réussi localement. Le service worker généré référence 12 entrées précachées. Le scénario de vente isolé a vérifié la présence d’un seul appareil dans deux compteurs, le capital inchangé à réception, la marge attendue après vente, le changement de mois avec perte et frais, puis le retour du capital après annulation. Aucun dossier utilisateur n’a servi de cible aux tests.
