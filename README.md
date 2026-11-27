# Corpus (version 2.0.0)

Le suivi de Céleste, en poche : PWA personnelle de soin du corps (repos, repas, reps), hors connexion, un seul profil.
Svelte 5 + Vite + vite-plugin-pwa, polices embarquées (`@fontsource`), données dans IndexedDB (`corpus`). Spécification : dossier de gel v0.3 (et décisions du 26/11/2026).

## Lancer, tester, publier
- `npm install`, puis `npm run dev` (développement) ou `npm run build` (dossier `dist/`).
- `npm test` : 16 tests des modules purs (BMR, équilibre, poids, semaine, records, store, synchro, forme et niveaux).
- Publication : GitHub Pages, comme les autres applis. Le dépôt contient `.github/workflows/deploy.yml` (tests, build, déploiement à chaque envoi sur `main`). Activer Pages, source « GitHub Actions ». `base: './'` : fonctionne quel que soit le nom du dépôt.
- Mise à jour : incrémenter `version` dans `package.json` et `APP_VERSION` dans `src/lib/version.js`. Le bandeau « Nouvelle version disponible » apparaît ; les données ne sont jamais effacées.

## Organisation
- `src/lib/` : modules purs, sans interface (testables sous Node) : `bmr`, `poids`, `equilibre` (moyennes, couleurs, états, Cap, rappels), `semaine` (cumul du lundi), `records`, `calc` (durées, niveaux, forme, séance de départ), `chrono`, `store` (schéma v2, migration, validation, export/import, purge), `db` (IndexedDB), `sync` (voyant, phase 2), `photos`, `data` (matériel, bibliothèque).
- `src/app.svelte.js` : état réactif, annulation, persistance, actions.
- `src/pages/`, `src/sheets/`, `src/ui/` : écrans, feuilles de saisie, composants.
- `src/styles/` : `tokens.css` (jetons de la charte Baroque), `app.css`.
- `src/data/exercices.json` : bibliothèque de PersoFit (59 exercices). Trois exercices de méditation s'y ajoutent dans `data.js`.

## Règles reprises du gel
- Seuil sport : **120 min par semaine** (repère par jour : 17 min). Sommeil : 7 h 30. Barres : braise < 75 %, doré 75-90 %, vert ≥ 90 % ; doré au-delà de 130 % pour repas et reps.
- Poids : moyenne mobile sur 3 pesées. Âge calculé depuis la date de naissance.
- Photos : gardées jusqu'à suppression manuelle, **effacées automatiquement après 30 jours**.
- Forme du jour remise à « Normal » chaque jour ; niveau mémorisé par exercice (comme PersoFit), prioritaire sur la forme.
- Pas d'import PersoFit. Premier lancement comme PersoFit : pas d'écran dédié, une note sur l'accueil renvoie vers la fiche et les charges.

## Particularités à connaître
- Le sport de la semaine se calcule sur les **séances terminées** (durée réelle) : un exercice coché ne compte qu'après « Terminer la séance ».
- La barre d'annulation (6 s) est un instantané en mémoire, jamais synchronisé.
- La synchronisation avec Céleste est préparée (voyant, réglages, estampilles `mod`, suppressions douces) mais inactive : phase 2.
- Les données de santé restent sur le téléphone ; l'export JSON ne contient pas les photos.
- Application de suivi, pas un avis médical. Polices Cinzel et EB Garamond (SIL Open Font License).
