# Garage et pièces · Mission 06.1.1 · Version 0.6.2

## Audit et diagnostic

La version 0.6.1 (c96c810) conserve dans IndexedDB des dossiers contenant les dépenses, les pièces, les photos, les interventions, le journal et les informations de vente. Le stock autonome utilise le magasin parts. Le répertoire partagé des fournisseurs utilise preferences.

Analytics lit expenses[].date pour les dépenses réelles. Un lien expenseId désigne une ligne existante. Dans la version précédente, Parts initialisait la date des nouvelles lignes avec ordered. Lors du rattachement à une dépense existante, la mise à jour portait sur le montant et la nature, sans renseigner la date manquante. La commande et la réception pouvaient donc être datées, tandis que le paiement restait inconnu. Finances renvoyait vers Parts pour la modification et Parts ne proposait aucun champ de paiement. La situation a été reproduite sur une copie synthétique. La capture indique une date de dépense manquante, sans identifier avec certitude la ligne réelle ni sa date.

Les champs de date utilisent le format ISO AAAA-MM-JJ. Aucun problème de conversion n’a été observé. Aucune date existante n’est remplacée à la mise à jour. Il est impossible de distinguer après coup les dates autrefois copiées depuis une commande des dates effectivement confirmées.

## Règles retenues

- L’archive est une vue des fiches vendues ou archivées manuellement. Aucun transfert, clonage ou effacement. Les ventes sans date sont incluses. Le statut Vendu, le bilan et la chronologie restent exploitables. Une vente validée quitte le Garage actif dès enregistrement. L’annulation confirmée restaure le statut opérationnel précédent, avec choix explicite si celui-ci est inconnu. Une ancienne archive manuelle conserve le mécanisme de restauration existant.
- Le prix d’achat suit la date d’acquisition, les frais de vente suivent la vente. La dépense réelle suit son paiement et contribue au capital même sans date. Une pièce liée n’est jamais additionnée une deuxième fois. Les prévisions restent exclues des dépenses réelles. Les fonctions de marge, capital et ROI restent inchangées.
- La date de paiement d’une pièce liée est celle de sa dépense. Pour une pièce autonome, paid reste facultatif et sans impact sur le bilan des appareils. La reprise de la commande requiert une confirmation. La réception seule ne renseigne aucune date de paiement.
- Le répertoire reste unique. Les noms et alias normalisés évitent les doublons. Un fournisseur ponctuel reste visible dans l’historique des pièces. La case d’ajout le rend disponible dans les sélecteurs des commandes suivantes. Un Amazon déjà enregistré est conservé.
- Le compteur des données à compléter porte sur chaque information manquante. Chaque dépense réelle non datée possède son propre formulaire. Pour une vente sans prix ni date, compléter la vente dans Finances. Les montants ne sont jamais déduits d’une estimation.

## Protection des données

Aucune migration physique, aucun changement de version IndexedDB, aucun retraitement automatique. Relire le même dossier donne le même classement. Le JSON v3 reste lisible et accepte deux propriétés facultatives supplémentaires, sourceDetail et paid. Conserver les exports récents pour une restauration dans la version actuelle ou ultérieure. Les anciens textes de provenance et d’état restent proposés. Les écritures de Parts couvrent en une transaction les pièces, les dossiers et le répertoire. Analytics contrôle la révision du dossier pour éviter d’écraser une modification concurrente.

## Fichiers

- src/model.ts, src/Garage.tsx, src/Sheet.tsx, src/Workflow.tsx, src/main.tsx et src/garage.css pour les modèles, les sélecteurs, la navigation et les archives.
- src/Parts.tsx, src/partsStore.ts, src/suppliers.ts et src/Suppliers.tsx pour les paiements et le répertoire.
- src/analytics.ts et src/Analytics.tsx pour le détail des anomalies et la correction directe.
- src/Transfer.tsx, package.json et package-lock.json pour la version.
- garage-test.mjs, parts-test.mjs et workflow-test.mjs pour les contrôles de régression.
- README.md, CHANGELOG.md et RAPPORT-0611.md pour la documentation.

## Contrôles de livraison

Les contrôles utilisent Chromium Linux, des profils jetables et des jeux de test synthétiques. Le cas de référence est fourni au lancement local par variable d’environnement et ne fait pas partie des données de démonstration ni du code versionné. Les commandes de test sont exécutables après npm run build et npm run preview. WORKSHOP_ORIGIN désigne l’origine du serveur de test.

- workflow-test.mjs vérifie la restauration d’un ancien dossier au double indicateur, la proposition de date de commande, une date de paiement distincte, l’actualisation du mois, la correction dans Parts, la réception à une troisième date et la présence d’une seule ligne. Le test vérifie les valeurs attendues de capital et de potentiel, l’ajout au répertoire, la vente, les Archives depuis Plus, la conservation de la provenance et de l’état, la modification sans réactivation, puis l’annulation, la relance hors ligne et la restauration.
- garage-test.mjs couvre les sélecteurs, la précision libre, les filtres, la photo, l’archivage manuel, l’import CSV d’une vente sans date, la disparition de la vente du Garage actif et son résultat dans les Archives après réouverture.
- parts-test.mjs couvre les fournisseurs prédéfinis et personnalisés, la saisie d’un doublon normalisé, une ancienne pièce avec fournisseur libre, la dissociation, les justificatifs, la réception partielle, l’absence de date de paiement déduite automatiquement et la comptabilité.
- analytics-test.mjs, finance-test.mjs et check.mjs couvrent les calculs, les périodes, les largeurs de document et la navigation hors connexion. vision-test.mjs vérifie le parcours de reconnaissance locale et le stockage des scans.

Deux problèmes ont été reproduits puis corrigés pendant les essais. Une valeur par défaut vide pouvait masquer la date de la dépense liée. Le contrôle de structure des sauvegardes demandait aussi à tort la précision de provenance dans les anciens fichiers. Le champ est désormais facultatif sans relâcher les contrôles d’identité et de liaison.

## Parcours manuel sur appareil Apple

1. Exporter une sauvegarde JSON depuis l’icône habituelle, ouvrir la PWA en ligne, fermer toutes les fenêtres Workshop puis relancer. Vérifier la version dans Plus. Ne pas désinstaller l’application.
2. Comparer les fiches du Garage actif et des Archives, les photos, les historiques et le bilan global avec les données antérieures. Contrôler que les ventes sans date sont présentes dans les Archives.
3. Dans Analytics, ouvrir la dépense à compléter. Vérifier la désignation, le fournisseur et le montant. Confirmer la date exclusivement avec une preuve de paiement. Vérifier le mois, la disparition de cette anomalie et la fiche pièce. Une correction de date seule doit laisser le capital et le bénéfice global inchangés.
4. Dans un profil de test séparé, essayer les menus et le clavier de date sur iPhone et iPad, avec les zones de sécurité en portrait et paysage. Vérifier la relance depuis l’écran d’accueil en mode avion et le retour depuis une archive. Refaire le parcours dans Safari sur Mac. Ne pas annuler une vente réelle pour tester.

## Résultat final avant publication

Compilation TypeScript et Vite réussie, 12 ressources précachées. Les sept programmes de test ci-dessus ont terminé avec le code 0 sur la compilation corrigée. Les vérifications de largeur couvrent 320, 375, 390, 402, 768 et 1280 pixels CSS pour le parcours Smart Workflow. Le test complémentaire de mise à jour a servi successivement les versions 0.6.1 et 0.6.2 sur la même origine, activé le nouveau service worker puis rouvert la PWA hors connexion. Le contenu IndexedDB du dossier témoin, photo et scan inclus, était identique. Aucune validation physique Apple n’a été réalisée.
