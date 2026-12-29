# Workshop Analytics · Mission 06.1

## Audit de la version 0.5.2

Départ sur la branche main au commit b895f73. Une fiche Garage contient son achat, ses dépenses, ses pièces associées, sa vente et le suivi Smart Workflow. Les pièces peuvent pointer vers une ligne par expenseId. Workshop Parts répercute sur cette ligne la nature réelle ou prévisionnelle et le montant net de remboursement. La validation existante contrôle la cohérence du lien. Les frais supplémentaires de vente sont portés par flow.fee. Une annulation restaure le statut et retire ces frais du bilan. Le magasin des pièces indépendantes contient aussi du stock sans imputation à un dossier.

Analytics travaille en lecture sur les fiches du mode sélectionné. Les sélections de période restent dans la page pendant la consultation d’une fiche. Aucune saisie financière, table dérivée, nouvelle API ou bibliothèque. Les données de démonstration restent distinctes. Les chiffres et la courbe fixes de démonstration du Résumé ont été retirés afin de partager les chiffres des fiches avec Analytics.

## Calculs et périmètre

- Les calculs monétaires utilisent des centimes entiers. La fonction payments énumère l’achat, les dépenses réelles et les frais de vente. La fonction finance sert aux calculs individuels, balance aux périodes et aux graphiques. Les lignes à montant nul n’ajoutent aucun flux. Une pièce liée déjà payée est ainsi incluse une fois même si la livraison reste en attente.
- Chiffre d’affaires et coût des ventes suivent la date réelle de vente, même si les achats sont antérieurs. La marge réalisée retranche tous les coûts réels des appareils vendus. La moyenne divise cette marge par le nombre de ventes et arrondit au centime. Le ROI divise la marge par le coût des ventes et multiplie le résultat par cent. Aucun ROI sans base positive.
- Les dépenses suivent les dates d’acquisition, de dépense et de vente pour les frais de vente. Les barres de flux ne mesurent pas la marge. Une vente ou dépense non datée contribue à l’historique, jamais à un mois arbitraire. Le coût d’une vente datée comprend aussi ses coûts connus non datés. La rubrique Données à compléter est globale.
- Capital actuel et potentiel incluent une fois chaque fiche acquise non vendue, même si elle cumule plusieurs indicateurs. Les archives conservent leur situation financière comme dans le Résumé. Un projet d’achat est exclu. Le potentiel déduit dépenses réelles et prévisions restantes de l’estimation. Les marges précèdent le travail, les cotisations et la fiscalité.
- Un achat inconnu pouvait auparavant augmenter la marge comme si son coût était nul. Le calcul est désormais indéterminé. Un prix gratuit explicitement saisi reste valable. Une somme incomplète est distinguée des montants connus. Les estimations absentes ne sont pas extrapolées.
- Les dates de paiement sont celles enregistrées dans les dossiers. Parts peut initialiser la date d’une dépense avec la date de commande. Un remboursement réduit la ligne initiale. Il n’existe pas de flux bancaire séparé. Le stock autonome et les pièces sans dépense liée restent hors bilan des appareils, conformément aux règles de Parts. Les dépenses mixtes Pièces et livraison restent indivisibles.

## Fichiers

| Chemin | Rôle |
| --- | --- |
| src/Analytics.tsx, src/analytics.css | Page, sélecteur, graphiques et accès aux fiches |
| src/analytics.ts | Périodes, portefeuille actuel, informations manquantes |
| src/model.ts | Paiements partagés, agrégation et garde-fous |
| src/main.tsx, src/Dashboard.tsx | Navigation et cohérence du Résumé |
| src/Garage.tsx, src/Investment.tsx | Coûts connus et ventilation partagée |
| src/Transfer.tsx, package.json, package-lock.json | Version 0.6.1 |
| analytics-test.mjs | Calculs, tests navigateur et restauration isolée |
| README.md, CHANGELOG.md, RAPPORT-061.md | Utilisation, historique et vérifications |

## Données et déploiement

Aucune migration IndexedDB. Sauvegarde JSON v3 et lecture des versions précédentes inchangées. Aucun accès aux dossiers réels pour les tests. Les ressources et le service worker sont régénérés par le build Vite. Les fichiers de Vision et le logo sont inchangés.

## Vérification manuelle restante

Sur iPhone et iPad, ouvrir la PWA installée, vérifier la version dans Plus et tester le sélecteur de dates en portrait et paysage. Toucher les barres extrêmes, vérifier le cadre de sélection, les zones de sécurité et le défilement jusqu’aux fiches incomplètes. Ouvrir une fiche et revenir à la période sélectionnée. Après chargement en ligne, fermer et relancer en mode avion. Sur Mac, répéter dans Safari avec clavier et pointeur. Avant toute manipulation réelle, faire une sauvegarde JSON. Ne pas supprimer la PWA.

## Tests techniques

Compilation de production réussie avec TypeScript, Vite et génération du service worker (12 ressources précachées). Les avertissements de Vite concernent les directives et annotations des dépendances Lucide et Zod. Ils n’ont pas bloqué la compilation.

Les vérifications utilisent Node 24, Chromium Linux et des profils temporaires. Reproduction avec npm run build puis npm run preview et chaque programme lancé avec Node. Les paramètres du dossier de référence sont passés localement au test de calcul. Ils ne sont pas inclus dans le dépôt.

| Test | Couverture |
| --- | --- |
| analytics-test.mjs | Vente positive, perte, inconnues, prévisions, ventes et dépenses sans date, période vide, changements de mois, année, intervalle inclusif, pièce commandée liée et projet exclu |
| analytics-test.mjs dans Chromium | Import JSON v3, actualisation hors ligne, double accès, montant interactif, navigation fiche et retour, période invalide et absence d’erreurs console |
| finance-test.mjs | Calculs historiques, archivage et vente sans date |
| parts-test.mjs | Liaison, montant, réception, annulation, remboursement, stock et restauration |
| check.mjs et garage-test.mjs | Navigation, PWA, Garage, photos, modes et compatibilité des imports |
| workflow-test.mjs | Clôture et correction de vente, perte, annulation, changement de mois, fournisseurs, relance et sauvegardes |
| vision-test.mjs | Reconnaissance locale, restauration, cache et réouverture |

Le premier passage Parts a détecté une catégorie vide issue d’un remboursement intégral. Le bilan ignore désormais les flux de montant nul sans effacer les lignes. Le premier contrôle visuel a aussi détecté des mois initialement hors champ dans la vue annuelle. Le test vérifie maintenant le document et les deux graphiques à 320, 375, 390, 402, 768 et 1280 pixels CSS. Les captures à 390 et 1280 pixels ont été relues.

Un serveur local de test a servi successivement la 0.5.2 reconstruite depuis b895f73 et la 0.6.1 sur la même origine. Après fermeture, activation du nouveau service worker et réouverture hors ligne, le contenu de la fiche de test dans IndexedDB était identique, scan et photo compris. Le moteur Vision était disponible et Analytics accessible.

Bilan final · Les sept programmes de test sont sortis avec le code 0 sur la compilation corrigée. Aucune validation physique Apple n’a été effectuée.
