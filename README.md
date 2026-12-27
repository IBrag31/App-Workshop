# App-Workshop 0.1.0

PWA en français pour la réparation et la revente d’électroménager. React, TypeScript, Vite et IndexedDB. Aucun service distant requis.

## Démarrage

Avec Node 24, lancer `npm ci` puis `npm run dev`. Pour tester la PWA, utiliser `npm run build` puis `npm run preview -- --host 127.0.0.1`. Le service worker est généré uniquement pour la production. Servir tout le contenu de dist sur une origine HTTPS dédiée ou sur localhost. Les chemins relatifs permettent un sous-répertoire. Éviter l’ouverture directe du fichier HTML.

Sur iPhone ou iPad, ouvrir l’URL HTTPS dans Safari, choisir Partager puis Sur l’écran d’accueil et confirmer. Sur macOS compatible, utiliser Ajouter au Dock dans Safari. Ouvrir une première fois en ligne depuis l’icône et attendre la mise en cache avant de déconnecter le réseau.

## Premier usage

Le badge Démo ouvre les paramètres. Choisir **Ouvrir mon atelier** pour commencer sans appareil. Enregistrer un appareil depuis la démonstration bascule aussi vers l’atelier réel. Les exemples sont en lecture seule et ne sont jamais copiés dans la base. Les fiches réelles sont modifiables depuis le Garage.

Les données restent dans le stockage du navigateur ou de l’application installée. Elles peuvent disparaître si les données du site sont effacées. Pas de synchronisation ni d’export dans cette version.

## Maintenance

- src/data.ts contient les modèles, statuts et magasins. Pour une migration, augmenter la version de la base workshop et ajouter une étape conditionnelle sur oldVersion dans upgrade en préservant les précédentes.
- src/main.tsx gère les onglets, les fiches et les préférences. Dashboard.tsx et Tools.tsx portent le résumé, le scanner et la simulation.
- public/logo.svg sert de favicon. Exécuter `node icons.mjs` pour régénérer les PNG puis reconstruire.
- Pendant la prévisualisation sur le port 4173, lancer `node check.mjs`. Définir CHROMIUM si le binaire est ailleurs que dans /usr/bin/chromium. Le test utilise un profil temporaire.

Voir [le rapport](RAPPORT.md) pour les limites de cette mission.
