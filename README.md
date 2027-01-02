# App-Workshop 0.8.1

PWA en français pour la réparation et la revente d’électroménager. React, TypeScript, Vite et IndexedDB. Aucun service distant requis.

## Démarrage

Avec Node 24, lancer `npm ci` puis `npm run dev`. Pour tester la PWA, utiliser `npm run build` puis `npm run preview -- --host 127.0.0.1`. Le service worker est généré uniquement pour la production. Servir tout le contenu de dist sur une origine HTTPS dédiée ou sur localhost. La base Vite est fixée à `/App-Workshop/`. Éviter l’ouverture directe du fichier HTML.

Sur iPhone ou iPad, ouvrir l’URL HTTPS dans Safari, choisir Partager puis Sur l’écran d’accueil et confirmer. Sur macOS compatible, utiliser Ajouter au Dock dans Safari. Ouvrir une première fois en ligne depuis l’icône et attendre la mise en cache avant de déconnecter le réseau.

## Navigation adaptative

La largeur de la fenêtre détermine la présentation. En dessous de 768 px, cinq onglets restent sous le contenu défilant. Entre 768 et 1 199 px, la barre latérale affiche par défaut ses pictogrammes. À partir de 1 200 px, elle affiche aussi ses libellés. Le bouton supérieur de la barre inverse ce choix et le mémorise sur cette installation. Survoler un pictogramme pour afficher son nom ou utiliser Tab et Entrée. Les fiches et la prise de vue conservent leur mode immersif.

Le changement de taille ne change ni l’atelier ni les données. La préférence d’affichage appartient à cette fenêtre d’installation via le stockage local de son origine. Elle ne fait pas partie des sauvegardes. Une sauvegarde de l’atelier est recommandée avant chaque mise à jour. Ne pas effacer les données du site.

Après compilation, lancer la prévisualisation puis `node adaptive-test.mjs` avec Chromium. Pour conserver les captures, définir SHOTS vers un répertoire existant. Voir [le rapport de validation](RAPPORT-081.md).

## Premier usage

[Ouvrir Workshop](https://ibrag31.github.io/App-Workshop/). Le badge Démo ouvre les paramètres. Choisir **Ouvrir mon atelier** pour afficher ses données locales. La démonstration est en lecture seule. La roue dentée permet de changer de mode sans effacer de données.

Dans Garage, le bouton + ouvre la création. Seul le type est obligatoire. Le statut initial proposé est Acquis. Choisir Acquisition envisagée pour un projet. Ouvrir une fiche, toucher le crayon, modifier les rubriques souhaitées puis enregistrer. L’étoile désigne la miniature. Une liste de contrôles est propre à chaque appareil. Les suggestions par type sont modifiables et ne constituent aucune certification.

Dans l’historique des ventes, le tri Date suit la date de vente. Ailleurs, il utilise la date d’acquisition, à défaut la création locale. Les imports sans date restent en fin de liste. L’archivage conserve les finances et le statut précédent. La suppression confirmée retire la fiche, ses dépenses, ses pièces associées et ses photos.

## Utiliser la fiche plein écran

Le bouton retour ramène à la recherche, aux filtres et à la position précédente du Garage. Un dossier dont le statut vient de changer peut ne plus correspondre au filtre actif. La barre principale disparaît dans la fiche. Les quatre rubriques restent accessibles pendant le défilement.

- **Identité** regroupe les informations de l’appareil. Les anciens codes restent dans Identifiants constructeur ou Autres identifiants. Les champs E-Nr et FD apparaissent pour les marques concernées, PNC pour les familles compatibles. Scanner la plaque ouvre Workshop Vision depuis Identité ou Photos.
- **Réparation** permet de saisir le diagnostic, les interventions datées, les pièces et les contrôles. Les suggestions commencent décochées. Une pièce sans liaison financière reste indicative. Ouvrir la pièce pour la relier à une dépense existante ou créer une ligne.
- **Finances** détaille les coûts réels et affiche les prévisions séparément. La catégorie combinée Pièces et livraison reste groupée si la ventilation est inconnue. Utiliser **Enregistrer une vente** sur un appareil acquis, saisir le montant et la date, puis confirmer. Pour corriger une vente passée, choisir Modifier la vente dans Finances. Toute modification du montant ou de la date demande confirmation.
- **Photos** propose la caméra et la photothèque. Ouvrir une image pour la reclasser, la choisir comme principale ou la retirer. Une même image peut apparaître dans sa catégorie et en couverture sans être stockée deux fois.

Le crayon ouvre l’édition. Les ajouts, changements de photo et contrôles cochés sont à valider avec **Enregistrer**. **Annuler** permet d’abandonner le brouillon. En consultation, la pastille de statut agit directement sur le dossier. Le menu à trois points donne accès à l’archivage, à la restauration et à la suppression définitive avec confirmation.

La mise à jour 0.7.0 réutilise la base et les dossiers existants sans import initial. Ne pas réimporter les données pour mettre à jour l’application. Les sauvegardes 0.2.1 restent lisibles. Les nouveaux champs facultatifs ne sont pas destinés à une restauration dans une ancienne version de Workshop.

## Sauvegarde et import privés

1. Dans l’atelier réel, choisir **Plus → Sauvegardes → Exporter en JSON**. Conserver une copie datée hors de l’application. Ce fichier non chiffré contient les fiches et les photos. Ne jamais le placer dans le dépôt ni dans public.
2. Choisir un fichier dans la même rubrique ou coller le texte CSV ou JSON et toucher **Prévisualiser**. Déplier les lignes pour vérifier les montants, les statuts et les doublons. Fermer pour annuler. Seul **Confirmer l’import** écrit les données, dans une transaction unique.
3. Le JSON de sauvegarde Workshop v4 utilise les centimes. La restauration ajoute les identifiants absents et ne remplace jamais une fiche existante. Pour récupérer une version divergente, conserver les deux exports et comparer dans un autre profil vide.
4. Les imports simples acceptent un CSV UTF-8 avec en-têtes, un tableau JSON d’objets ou la première feuille XLSX. Utiliser des dates AAAA-MM-JJ, des références au format texte et des prix en euros avec point ou virgule, sans symbole. Laisser les valeurs inconnues vides. Fournir type et status (libellé exact du Garage, hors Archivé). Un id stable est recommandé. La détection compare aussi série et marque ou, à défaut, type, marque, référence, date d’acquisition, achat et vente. Deux appareils strictement semblables peuvent être signalés comme doublons. Les distinguer par numéro de série.

Colonnes acceptées pour l’import simple, toutes facultatives sauf type et status.

```text
id;type;brand;model;ref;technical;serial;maker;source;condition;specs;notes;status;purchase;partsCost;category;sale;sold;estimate;acquired;symptoms;diagnosis;plan;codes;measures;repairNotes;minutes;original;year
```

purchase désigne le prix d’achat, partsCost une ligne de dépense définie par category, sale la recette réelle et estimate la revente prévue. acquired et sold sont les dates d’achat et de vente. L’import simple ne crée ni interventions ni dates historiques.

## Lecture du bilan

- Le bénéfice réalisé retranche des ventes chiffrées le coût réel des seuls appareils correspondants. Une vente sans montant n’est pas assimilée à zéro. Le ROI global divise le bénéfice par la somme des coûts des ventes. Un dénominateur nul donne un indicateur indisponible.
- Les dépenses incluent achats et frais réels, même sur les appareils encore en stock. Le capital est le coût réel des appareils non vendus. Un projet n’engage rien. Après confirmation, les frais marqués prévisionnels restent à confirmer individuellement.
- Le bénéfice potentiel retranche du prix prévu les coûts réels et prévus. Aucun salaire fictif ni coût absent n’est déduit. Le gain horaire utilise la durée totale saisie ou, à défaut, les minutes des interventions réalisées.
- La vue mensuelle rattache le bénéfice à la date de vente et les dépenses à leur propre date. Le prix d’achat suit la date d’acquisition. Les opérations sans date sont visibles dans Historique global. Le capital et les compteurs d’activité sont actuels.

## Stockage iOS

IndexedDB reste local. Safari et l’application installée peuvent avoir des espaces distincts. Aucune synchronisation automatique entre appareils. Les limites de quota, le manque d’espace, la suppression des données ou de l’application et la navigation privée peuvent entraîner une perte. Exporter régulièrement, particulièrement avant de changer d’appareil ou de restaurer. Le quota affiché est une estimation pour toute l’origine. Les photos volumineuses augmentent la mémoire nécessaire à l’export.

## Maintenance

- src/model.ts contient les règles et les modèles. src/data.ts gère IndexedDB. Pour une migration, augmenter la version de la base workshop et ajouter une étape conditionnelle sur oldVersion dans upgrade en préservant les précédentes.
- src/main.tsx gère les onglets, les fiches et les préférences. Dashboard.tsx et Simulation.tsx portent le résumé et la simulation. src/vision contient le scanner.
- public/logo.svg sert de favicon. Exécuter `node icons.mjs` pour régénérer les PNG puis reconstruire.
- Pendant la prévisualisation sur le port 4173, lancer `node check.mjs`, `node garage-test.mjs` et `node finance-test.mjs`. Définir CHROMIUM si le binaire est ailleurs que dans /usr/bin/chromium. Le test utilise un profil temporaire.

Voir [le rapport](RAPPORT.md) pour les limites de cette mission.

## Publication et mises à jour

1. Dans Settings → Pages du dépôt App-Workshop, choisir GitHub Actions comme source. Cette opération initiale nécessite un administrateur. Le dépôt public utilise les runners Linux standard.
2. Tester les changements avec Node 24, `npm ci`, `npm run build` et `npm run preview -- --host 127.0.0.1`. Ouvrir http://127.0.0.1:4173/App-Workshop/ et lancer `node check.mjs`, `node garage-test.mjs` et `node finance-test.mjs` dans un second terminal.
3. Pousser sur main. Le workflow Workshop Pages compile, teste puis publie uniquement dist. Vérifier les étapes build et deploy dans Actions. Pour republier, choisir Run workflow sur main.
4. Après le déploiement, vérifier le site avec `WORKSHOP_ORIGIN=https://ibrag31.github.io node check.mjs`. Le test utilise un profil temporaire distinct et vérifie aussi le mode hors connexion.
5. Pour installer une mise à jour, enregistrer les saisies, ouvrir Workshop en ligne, laisser le téléchargement finir puis fermer toutes ses fenêtres et le rouvrir. Le nouveau Service Worker prend le relais quand les anciens clients sont fermés.

Conserver l’origine HTTPS, le chemin, l’identifiant du manifeste et la base IndexedDB workshop. Le cache Workbox contient les fichiers de l’application. Son renouvellement ne supprime pas les fiches. Ne jamais effacer les données du site ou désinstaller pour mettre à jour. Tester les migrations sur une copie avant publication. Le stockage est propre au profil et à l’origine, pas au sous-dossier. Les autres sites sur la même origine doivent être de confiance. Les données de localhost ne sont pas transférées.

Sur iOS, installer avant de saisir les données réelles. Après la première ouverture en ligne depuis l’écran d’accueil, vérifier le lancement en mode avion et la réouverture d’une fiche de test dans la même installation.

## Workshop Vision 0.3.2

Dans la PWA ouverte en ligne, choisir Scanner puis Installer le moteur (9 Mo). Attendre « Prêt » avant de couper le réseau. Si le cache a été évincé, refaire cette opération. En cas d’indisponibilité, fermer toutes les fenêtres puis rouvrir en ligne sur HTTPS. Ne pas effacer les données du site.

Activer la caméra ou importer une photo. Éviter les reflets. Ajuster le cadre et l’inclinaison puis valider. Vérifier chaque référence sur l’original, corriger le texte et choisir un dossier ou en créer un. Remplir l’identité manuellement. Appuyer sur Enregistrer dans la fiche avant de quitter. Une lecture non associée reste temporaire. Supprimer la photo associée supprime ses lectures. Les originaux et leurs éventuelles métadonnées font partie des sauvegardes JSON non chiffrées. Conserver ces fichiers en lieu sûr.

Voir [le rapport Vision](RAPPORT-VISION.md) pour les tests, les licences et les limites.

### Optimisation 0.3.2

La caméra s’ouvre en plein écran. Le cadre champagne initialise la zone de lecture et la photo entière reste disponible. Déplacer les quatre coins sur la plaque, puis utiliser Voir le cadrage. Les pointillés indiquent le zoom. Réglages avancés permet une correction automatique de l’inclinaison sur demande ou un ajustement manuel. Vérifier les bords après rotation.

Toucher la photo du résultat pour agrandir l’original. Si un caractère semble douteux, choisir Améliorer la lecture et comparer les variantes sous Passes OCR. La lecture numérique du suffixe est une hypothèse. Vérifier sur l’original avant de corriger. Une correction saisie reste prioritaire. Les variantes sont enregistrées avec le scan dans la fiche.

Les modèles restent ceux de la version précédente. Une installation existante complète ne demande aucun téléchargement supplémentaire du moteur. Consulter [la comparaison 0.3.1 et 0.3.2](RAPPORT-032.md).

## Workshop Parts 0.5.2

Ouvrir **Résumé → Pièces détachées** ou **Plus → Pièces détachées**. La démonstration garde le stock réel masqué. Dans le Garage, ouvrir une fiche enregistrée en consultation puis **Réparation → Pièces nécessaires**. Le bouton + présélectionne cet appareil. Associer une pièce existante propose les pièces sans appareil. Pour changer d’appareil, ouvrir la fiche pièce et modifier l’association. Une pièce installée doit d’abord être désinstallée en choisissant son nouvel état.

- Les compteurs indiquent des fiches de pièces. Une commande expédiée ou partiellement reçue reste dans Commandées. Le filtre Statuts permet aussi de retrouver les commandes annulées, retournées et les pièces installées.
- La désignation suffit pour créer une pièce. La quantité vaut un par défaut. Pour une livraison fractionnée, saisir la quantité reçue cumulée. Tout réceptionner remplit la quantité complète. Les dates de commande et de réception restent facultatives. Enregistrer pour valider chaque étape.
- Le champ Fournisseur propose Sogedis, Spareka, SOS Accessoire et FixPart et accepte d’autres noms. Un lien produit ou transporteur ouvre le site concerné sur demande et requiert généralement une connexion.
- Pour un achat déjà comptabilisé, choisir **Finances → Dépense de l’appareil** puis la ligne existante. Si le détail est inconnu, conserver le total livraison comprise. Une ligne ne peut être rattachée qu’à une seule fiche pièce. Pour un lot, utiliser la quantité. Une facture groupée doit être ventilée manuellement avant d’associer plusieurs références.
- Pour une nouvelle dépense, sélectionner explicitement **Créer une dépense**, renseigner le montant et choisir sa nature. La prévision est proposée par défaut. Ni le statut de la commande ni sa réception ne transforment une prévision en dépense réelle. Sans liaison, la pièce reste hors des calculs de l’appareil.
- Une annulation ou un retour neutralise une prévision liée. Pour une dépense réelle, saisir le montant cumulé effectivement remboursé. Le montant net est actualisé sur la ligne d’origine après confirmation. Les changements sont visibles dans Finances. Une dissociation ou une suppression de pièce conserve la dépense. Pour rattacher la pièce, réutiliser cette ligne.
- Enregistrer les changements avant de quitter. Les photos JPEG, PNG, WebP et les factures PDF ou images sont stockées localement. Les sauvegardes JSON v4 incluent ces fichiers et le stock. Les sauvegardes v1 et v2 restent importables. Exporter une copie avant la mise à jour, sans désinstaller Workshop ni réimporter les dossiers existants.

Pendant la prévisualisation de production, lancer aussi `node parts-test.mjs` et `node vision-test.mjs`. Voir le [rapport de la mission](RAPPORT-051.md) et le [journal des modifications](CHANGELOG.md).

## Smart Workflow 0.5.2

- Le Résumé compte séparément le travail et les besoins en pièces. Une même fiche peut contribuer à deux cartes. Utiliser **Appareils en cours** pour compter les appareils distincts. Toucher une carte pour filtrer le Garage.
- Dans Réparation, signaler si besoin une attente supplémentaire et la lever manuellement. Une pièce nécessaire reste bloquante pendant une livraison partielle. Pour affecter le stock, choisir l’appareil et le statut Réservée. Une pièce facultative, annulée ou retournée ne bloque plus. Si un ancien statut est à confirmer, sélectionner le statut principal depuis la fiche.
- Après validation du dernier contrôle, accepter ou refuser la proposition de préparation à la vente. Vérifier les avertissements concernant les travaux et pièces en cours.
- Dans Finances, indiquer uniquement les frais de vente qui ne sont pas déjà comptés. Vérifier le récapitulatif puis confirmer. Annuler la vente rétablit le statut antérieur ou demande un choix si celui-ci est inconnu. Retrouver les ventes dans Plus → Historique des ventes.
- Dans Plus → Fournisseurs, ouvrir une fiche pour consulter ses commandes, copier une référence ou visiter le site. Les fournisseurs personnalisés peuvent être renommés et archivés. Leurs anciens noms restent associés aux commandes.
- Pour mettre à jour, exporter le JSON depuis la PWA utilisée, ouvrir en ligne puis fermer tous les onglets Workshop et relancer. Ne pas effacer les données du site. Les fichiers v3 incluent aussi les fournisseurs personnalisés et le journal de suivi.

Pour les tests de coordination, lancer `node workflow-test.mjs` pendant la prévisualisation. Voir le [rapport technique et le parcours de validation iPhone](RAPPORT-052.md).

## Workshop Analytics 0.6.1

Depuis Résumé, toucher **Workshop Analytics** dans la carte financière pour reprendre la période affichée. Dans Plus, la même entrée ouvre tout l’historique. Choisir Mois, Année, Historique ou Dates. Les bornes d’un intervalle personnalisé sont incluses. Toucher une barre pour lire les montants du mois. Les graphiques montrent six ou douze mois, avec douze mois pour une année. En vue historique, ils se terminent au dernier mouvement daté. Les indicateurs et la répartition couvrent toute la période demandée.

La marge et le ROI suivent la vente. Les barres de flux suivent les dates enregistrées pour les achats, les dépenses et les ventes. Un remboursement déjà déduit sur une ligne réduit son montant à sa date d’origine. Ce modèle ne reconstitue pas de relevé bancaire. Les frais de vente sont imputés au mois de vente. Une facture groupée Pièces et livraison reste groupée.

Le capital et les données à compléter concernent toujours l’ensemble de l’atelier. Un tiret indique un montant incomplet ou un ratio indéfini. En cas de coût inconnu, consulter les montants connus et ouvrir la fiche pour la compléter. Saisir zéro uniquement si un achat était réellement gratuit. Les pièces hors dossier ou sans liaison financière restent hors du bilan des appareils. Dans Parts, rattacher une pièce déjà payée à la dépense existante.

Lancer `node analytics-test.mjs` pendant la prévisualisation de production. Voir le [rapport Analytics](RAPPORT-061.md).

## Garage et pièces 0.6.2 · Mission 06.1.1

- **Garage → Archives** et **Plus → Archives** ouvrent les ventes et les dossiers archivés manuellement. Le filtre Vendu limite la liste aux ventes. Une ancienne vente sans date reste visible. Une simple modification de la fiche ne la remet pas en activité.
- **Archives → fiche → Finances → Revente** permet de modifier la vente en consultation. Si le crayon est actif, terminer la modification d’abord. Pour remettre un appareil vendu en activité, choisir Annuler la vente et confirmer le statut à restaurer. Le Garage actif est accessible avec le bouton de retour de la liste des Archives.
- **Identité → Acquisition** propose la provenance, un complément libre et l’état initial. Les anciennes descriptions sont conservées comme choix. Déplier Provenance et état dans le Garage pour filtrer les dossiers.
- **Pièces détachées → fiche pièce → Fournisseur** permet de sélectionner un fournisseur ou de saisir un autre nom. Cocher Ajouter au répertoire pour le proposer lors des commandes suivantes. Un nom déjà connu est réutilisé.
- **Date de paiement** est indépendante de la commande et de la réception. Dans la pièce, vérifier la dépense liée avant toute correction. Si elle existe déjà, sélectionner cette ligne. Ne pas créer une nouvelle dépense pour corriger une date. Reprendre la date de commande uniquement si elle correspond au paiement, puis enregistrer.
- **Workshop Analytics → Données à compléter** permet de renseigner la date manquante directement pour la dépense identifiée. Vérifier la désignation, le fournisseur et le montant puis choisir Enregistrer la date. Les dates d’achat et les dates de vente avec montant connu sont aussi accessibles. Si la date reste inconnue, laisser la ligne en attente.

Voir le [rapport technique de la mission](RAPPORT-0611.md).

## Simuler · 0.7.0

Dans **Plus → Paramètres**, définir si souhaité un taux horaire fictif. Il s’applique aux nouvelles simulations. L’historique conserve les taux saisis. Ce réglage local reste propre à l’installation.

1. Ouvrir **Simuler**. Renseigner les coûts en euros, le temps en heures décimales (1,5 pour 1 h 30) et la revente envisagée. Le point et la virgule sont acceptés. Saisir zéro pour un coût absent. Un tiret indique un montant manquant ou une division impossible.
2. Saisir le bénéfice souhaité dans Négociation. Un écart positif indique la réduction à obtenir. Un maximum négatif signifie que le prix de revente envisagé est insuffisant, même pour un appareil gratuit.
3. Facultatif, passer à Trois scénarios. Le mode simple correspond au scénario réaliste. Les deux autres scénarios commencent vides, hormis le taux par défaut. Les remplir séparément ou copier le scénario réaliste. Le mode simple conserve les autres valeurs.
4. Compléter les informations facultatives, puis enregistrer. L’historique permet de rouvrir, modifier, dupliquer, supprimer et comparer jusqu’à trois opportunités selon leur scénario sélectionné. En démonstration, passer à l’atelier réel pour enregistrer. Réinitialiser démarre une nouvelle simulation.
5. Pour créer une fiche, sélectionner le scénario voulu et confirmer. Indiquer une catégorie si elle manque. La fiche Acquisition envisagée ne génère ni coût réel ni capital. Les lignes estimées sont prévisionnelles. Une seconde ouverture retrouve cette fiche. Changer ou supprimer la simulation ne réécrit pas la référence de départ dans la fiche.
6. Sur la fiche, choisir Acquis. Renseigner le prix effectivement payé, y compris zéro pour un don. Corriger chaque dépense avant de décocher Prévisionnelle et renseigner sa date. Pour une pièce déjà budgétée, relier la dépense existante dans Parts. Ne pas compter deux fois une même dépense. Dans Finances, comparer les chiffres de départ et les chiffres réels.

L’export JSON v4 contient les simulations enregistrées et les références attachées aux fiches. La restauration accepte les versions 1 à 4 et ajoute uniquement les identifiants absents. Utiliser une version récente de Workshop pour lire les nouveaux exports. Exporter une sauvegarde avant toute mise à jour. Pour vérifier ce parcours sur une prévisualisation de production, lancer `node simulation-test.mjs`.

Voir le [rapport de la mission 07](RAPPORT-07.md).
