PAO — Progress · Adapt · Overcome
=================================

PAO est une appli web autonome : elle fonctionne sans internet, sans compte,
sans serveur et sans Claude. Tes données restent sur ton téléphone.

CONTENU DU DOSSIER
- index.html            l'appli complète (tout est dedans)
- manifest.webmanifest  permet l'installation sur l'écran d'accueil
- sw.js                 permet le fonctionnement hors ligne une fois installée
- icon-*.png            icônes

OPTION 1 — NETLIFY DROP (le plus simple, 2 minutes)
1. Sur un ordinateur, va sur https://app.netlify.com/drop
2. Glisse ce dossier entier dans la page.
3. Netlify te donne une adresse en https. Connecte-toi avec un compte gratuit
   pour que le site soit conservé et pour le renommer (ex. pao-pierre.netlify.app).

OPTION 2 — GITHUB PAGES
1. Crée un compte sur github.com puis un nouveau dépôt public (ex. « pao »).
2. « Add file » → « Upload files » → dépose tous les fichiers du dossier → Commit.
3. Settings → Pages → Source : « Deploy from a branch », branche « main », dossier « / ».
4. Après une minute, l'adresse s'affiche (https://ton-pseudo.github.io/pao/).

INSTALLER SUR LE TÉLÉPHONE
- iPhone : ouvre l'adresse dans Safari → Partager → « Sur l'écran d'accueil ».
- Android : ouvre l'adresse dans Chrome → menu ⋮ → « Installer l'application ».

SANS HÉBERGEMENT
Tu peux aussi ouvrir index.html directement. Sur ordinateur (Chrome, Edge,
Firefox) ça marche bien. Sur iPhone, l'ouverture depuis l'app Fichiers ne garde
pas toujours les données : préfère l'hébergement.

SAUVEGARDE
Profil → « Exporter tout » crée un fichier .json. Garde-le dans ton cloud.
« Importer » le restaure sur n'importe quel appareil.

COACHÉS
Profil → « Envoyer ce profil » : envoie le fichier à ton coaché (mail, WhatsApp…).
Il l'ouvre dans sa propre appli PAO avec « Recevoir un profil ».
Il peut te renvoyer son profil de la même façon pour que tu voies ses séances.

METTRE À JOUR L'APPLI
Remplace index.html par la nouvelle version au même endroit. Les données ne sont
pas effacées (elles sont stockées dans le navigateur, pas dans le fichier),
mais exporte une sauvegarde avant, par précaution.
