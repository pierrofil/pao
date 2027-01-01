# PAO (Progress · Adapt · Overcome) — guide pour continuer le développement

Appli web de musculation, en français, un seul fichier HTML, hors ligne, sans compte ni serveur. Site : https://pierrofil.github.io/pao/ (GitHub Pages, branche `main`, racine). **Ce dépôt est public : aucune donnée personnelle dans le code, les tests ou les commits.**

## Organisation
- Racine : ce qui est publié (`index.html`, `sw.js`, manifest, icônes). Fichiers générés, ne pas les éditer à la main.
- `dev/src/` : le code. `dev/build.py` assemble tout dans `dev/dist/`. L’ordre des fichiers compte : les suivants redéfinissent les fonctions des précédents, `fn = (base => function …)(fn)`.
- `dev/tests/` : tests Playwright. `dev/test.sh` construit et lance tout. `dev/tests/audit.py <prefixe>` fait des captures des écrans dans `dev/shots/` (à lancer depuis `dev/`).
- `dev/JOURNAL.md` : ce qui a été fait, les idées, les refus. À lire avant de proposer, à compléter après.

## Repères dans le code
- État : `localStorage` clé `pao_db_v1`, objet `DB`, profil actif `P()`. Toujours rester compatible avec les données existantes : un champ nouveau doit pouvoir être absent.
- `data.js` : exercices (`EX`), matériel, objectifs, sources. `engine.js` : programme, charges, 1RM, fatigue. `ui.js` : écrans et actions (`A.nom`, déclenchées par `data-a="nom"`). `features*.js` : ajouts par version.
- `features15.js` : sections repliables, recherche, séance guidée. `window.PAO_FLAT=1` (anciens tests) ou « Tout déplier » coupe ces sections.
- `features25.js` : mode « Vélo et course ». `enSim` calcule les semaines dans l’ordre (chacune part de ce qui a été placé), `enBuild` et `enPlace` placent les séances, `planBase` est redéfini quand le mode est actif. Les réglages d’une personne restent dans son téléphone, jamais dans le dépôt.

## Publier
0. `git fetch` d’abord : plusieurs sessions travaillent sur ce dépôt. Partir de `origin/main`, ne jamais forcer l’envoi.
1. Changer la version (`v3.x</p>` dans `ui.js`) **et** le cache (`pao-vNN` dans `build.py`).
2. `dev/test.sh` : tous les tests doivent passer. Ajouter un test pour toute nouveauté.
3. Regarder les captures en 390 px (sombre et clair), vérifier 320 px sans débordement.
4. Copier `dev/dist/index.html` et `dev/dist/sw.js` à la racine, commit, push sur `main`.

## Règles
- Consigne du propriétaire (01/01/2027) : améliorer l’existant, pas de rajout. Plus simple, plus beau (effets visuels sobres, coupés si « réduire les animations » est activé), plus ergonomique.
- Français simple, tutoiement, textes courts. Lisible sur téléphone : contraste d’au moins 4,5:1, zones tactiles d’au moins 38 px.
- Toute affirmation scientifique est vérifiée dans une source ouverte et citée (`SOURCES`). Sinon, l’écrire comme « choix de l’appli ».
- Pas de compte, pas de serveur, pas de suivi, pas de dépendance chargée en ligne.
- Ne jamais supprimer une fonction ou une donnée sans accord.
