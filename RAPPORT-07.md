# Workshop 0.7.0 · Simuler

## Diagnostic et parcours

L’ancien écran affichait sept champs sans état relié aux calculs et des tirets fixes. Il annonçait les calculs pour une mission ultérieure. Le magasin IndexedDB simulations existait déjà. Aucun dossier réel n’a été utilisé pour les essais.

Le mode simple édite le scénario réaliste. Les deux autres scénarios sont indépendants. On peut les remplir ou copier explicitement les hypothèses réalistes. L’historique permet de modifier, dupliquer, comparer deux ou trois simulations, ou supprimer après confirmation. Les données descriptives sont facultatives. En démonstration, les calculs restent accessibles sans écriture.

Dans Plus → Paramètres, le taux par défaut concerne les nouvelles simulations. Il reste local à l’installation. Les taux de chaque simulation font partie de la sauvegarde. Une heure et demie se saisit 1,5 ou 1.5. Indiquer 0 si le coût est nul. Un tiret signale une donnée manquante ou une division impossible.

## Calculs et contrôle de référence

Montants en centimes. Les résultats sont avant cotisations et fiscalité. Le travail fictif n’entre ni dans les dépenses ni dans le ROI.

| Indicateur | Calcul de contrôle | Résultat |
|---|---|---|
| Investissement et seuil financier | achat 50 + pièces 20 + trajet 10 + autres 0 | 80 € |
| Bénéfice financier | revente 150 − 80 | 70 € |
| Après valorisation | 70 − 2 h × 20 €/h | 30 € |
| ROI | 70 / 80 × 100 | 87,5 % |
| Gain horaire | 70 / 2 | 35 €/h |
| Achat maximum | 150 − 20 − 10 − 0 − objectif 60 | 60 € |
| Revente minimum | 80 + 60 | 140 € |
| Écart demandé moins maximum | 50 − 60 | −10 € |

Un maximum négatif signale un objectif inaccessible même pour un achat gratuit.

## Intégrité et fichiers

- src/estimates.ts et src/model.ts partagent les calculs de marge et ratios. Le schéma de simulation est versionné.
- src/simulationStore.ts et src/data.ts réutilisent IndexedDB v1. Aucune réinitialisation ni transformation des anciens dossiers. La conversion enregistre la simulation et la fiche dans une transaction. Une clé stable évite une seconde création pour la même simulation.
- src/Simulation.tsx, src/simulation.css et src/main.tsx assurent saisie, comparaison, historique, garde avant abandon et chargement à la demande. Le service worker généré précache aussi le module.
- src/Sheet.tsx et src/Tools.tsx gèrent l’acquisition, les préférences et la comparaison dans Finances. Une copie du scénario choisi reste dans la fiche après modification ou suppression de la simulation. Une dépense groupée pièces et livraison ne permet pas de déduire le coût isolé des pièces.
- src/Transfer.tsx exporte le JSON v4 et accepte les versions 1 à 4. La restauration est additive par identifiant.
- simulation-test.mjs et parts-test.mjs couvrent le parcours et le format de sauvegarde.
- package.json, package-lock.json, README.md, CHANGELOG.md et RAPPORT-07.md suivent la livraison.

À la conversion, le statut Acquisition envisagée ne crée aucun capital engagé. Pour confirmer l’achat, saisir explicitement le prix payé dans Finances, même si nul. Pour chaque ligne estimée, corriger le montant puis décocher Prévisionnelle uniquement après engagement réel.

## Vérifications sur profils jetables

Compilation de production réussie. Le test simulation-test.mjs vérifie le cas de référence, une perte, la gratuité, les décimales, les champs incomplets, les divisions par zéro et un objectif impossible. Sous Chromium, le parcours couvre les scénarios, l’historique, la conversion unique, la réouverture hors ligne et la restauration dans un profil vierge. Avec un achat réel de 45 €, des pièces à 18 €, un déplacement à 10 € et une vente à 130 €, la fiche affiche 57 € réalisés et conserve la prévision initiale. Largeurs contrôlées en pixels CSS de 320, 375, 390, 402, 768 et 1280.

## À confirmer sur matériel Apple

Sauvegarder avant mise à jour. Ouvrir la PWA installée en ligne puis la relancer. Vérifier la marge du titre sous la barre d’état, les derniers champs avec clavier décimal, le défilement et la rotation. Fermer puis relancer en mode avion et rouvrir une simulation. Vérifier également Safari iPad et Mac. Les tests Chromium ne reproduisent pas les zones de sécurité physiques ni la politique d’éviction du stockage iOS.

## Non-régression

Les sept autres scripts ont terminé avec le code 0 (finance-test, check, garage-test, analytics-test, parts-test, workflow-test et vision-test). Un essai complémentaire de mise à jour du service worker de 0.6.2 vers 0.7.0 a confirmé la conservation du dossier synthétique avec scan et le chargement hors ligne du simulateur.
