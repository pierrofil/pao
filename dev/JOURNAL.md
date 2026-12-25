# Journal des versions

- v3.8 (25/12/2026) : tractions et pompes (features22.js). Max trop loin des reps prévues (moins de la moitié après réserve) : 2 séries de plus à la moitié du max, puis 2 × 3 négatives de 5 s ; demande du coach, à la place de l’aide proposée en v3.7. L’aide reste pour sport santé et seniors, ou si on touche « Assisté ». Pas de négatives en décharge ou séance allégée. `curMax` suit le max au fil des séances. Le programme est généré sans ces séries, sinon l’ajustement à la durée enlève les tractions ; durée affichée recalculée (≈ 12 min de plus). Le test de niveau demande aussi le nombre de pompes. Sources : Izquierdo 2006, Vigouroux 2024 (grimpeurs confirmés). Test e2e30 complété.
- v3.7 (25/12/2026) : tractions et coachés (features22.js). Le test de niveau demande le nombre de tractions d’affilée (`p.maxR`) ; première séance = max moins la réserve, aide proposée s’il reste moins de la moitié de la zone, moitié du max au moins sans matériel d’aide (choix de l’appli). « Mes coachés » (déjà dans Profil depuis longtemps) refait : dernière et prochaine séance, douleur des 7 derniers jours, dernier envoi trop vieux ; ouvert par le bouton de profil en haut de tous les écrans. Les séances prévues déplacées (`p.moves`) partent aussi chez le coach. Test e2e30.
- v3.6 (25/12/2026) : la charge revient à la séance suivante (features21.js). Avant, un exercice en séries longues (reps + réserve > 12) était proposé sans poids à chaque séance : 205 fois sur 205 en « Sport santé », 193 sur 193 en endurance, 127 sur 173 en hypertrophie débutant (simulation de 12 semaines). Maintenant `prescribe` repart de la dernière séance, hausse de 10 % au plus (ACSM 2009), sans créer de 1RM (Reynolds 2006) ; cran suivant proposé mais pas imposé si la charge était facile. Consigne « Première fois » en reps de réserve, rappel si une série est validée sans poids, RPE 5 et 5,5 dans la liste en séance. Lisibilité : boutons d’au moins 38 px, textes grisés de la récupération, HYROX à 320 px, message qui ne couvre plus le chrono. Tests : `build.py` copie les icônes (sans elles, pas de service worker), e2e2 et e2e8 ne dépendent plus d’un dossier ou d’un fichier local ; e2e29 ajouté.
- v3.5 (25/12/2026) : déplacer une séance sur le calendrier (features20.js) : appui long et glisser, ou jour → « Déplacer » ; faites (date, heure gardée, 1RM recalculés) et prévues (`p.moves`, une fois ou chaque semaine) ; annulation ; le calendrier du mois montre le prévu.
- v3.4 (25/12/2026) : test « Trouver mon niveau » (features19.js) : modèle Santos Junior 2021 en 5 critères, activité (OMS, McKay 2022), variantes de mouvements ; la réponse santé n’est pas enregistrée ; nouveau test proposé après 3 mois.
- v3.3 (25/12/2026) : 26 objets (`OBJ`) et 106 trophées en 20 familles (`TRO`, `SUPR` dans features18.js) : records, progrès, reps, temps, curiosité, équilibre, mobilité, check-ins, séances allégées, course, vélo, natation, D+, semaine triathlon, surprises ; bloc « Presque ! ». Règle : aucun trophée ne récompense l’entraînement quotidien.
- v3.2 (25/12/2026) : dessins animés propres aux 184 exercices (features17.js : poses `FIG`, planche de contrôle `tests/sheet.py`) ; kilos soulevés comparés à des objets, trophées, image à partager ; mise à jour du programme du coach vers le coaché, par fichier ou code (features18.js).
- v3.1 (25/12/2026) : envoi des séances au coach (fichier .txt partagé, fusion par identifiant, réception Android par share_target), accord pour santé, poids et notes ; part du poids du corps pour 70 exercices, sauts compris (features16.js).
- v3.0 (25/12/2026) : lisibilité. Profil et programme en sections, outils rangés par usage, recherche, check-in replié, séance guidée (série active, réglages ± sans clavier, exercices finis repliés), textes plus grands et plus contrastés.
- v2.9 : niveaux par mouvement et remplacements permanents.
- v2.8 : WOD à deux. v2.7 et v2.6 : ballons. v2.5 : HYROX, traîneau, ergomètres, cordes, Swiss ball. v2.4 : vacances.

## Idées à étudier
- Séance par muscles qui remplace la séance du jour et fait avancer le programme (proposé, pas encore de réponse).
- Mémoire du téléphone : 7 profils avec 350 séances chacun font 2 Mo ; prévenir avant la limite du navigateur.
- Mètres et temps notés ensemble sur les ergomètres.
- Essai sur de vrais téléphones, iPhone et Android.

## Refusé ou écarté
- Élastique ou machine d’abord pour les petits nombres de tractions : le coach préfère petites séries et négatives.
- Lien Strava payant : import de fichiers à la place.
