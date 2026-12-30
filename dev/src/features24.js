/* PAO v3.10 — iPhone : protéger les séances ; séances enregistrées plus légères */
'use strict';

/* ================= iPhone et iPad ================= */
/* WebKit (blog, 24/03/2020) : Safari efface ce qu’un site a enregistré après 7 jours d’utilisation sans visite ; une appli de l’écran d’accueil n’est pas concernée.
   Elle a sa propre mémoire et démarre vide : il faut donc sauvegarder avant, restaurer après. */
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const hasData = () => Object.values(DB.profiles).some(p => p.program || (p.sessions || []).length || (p.cardio || []).length || (p.body || []).length || Object.keys(p.e1rm || {}).length);
const IOS_ADD = 'Dans Safari, touche <b>⋯</b> à droite de l’adresse, <b>Partager</b>, puis <b>Sur l’écran d’accueil</b>. Garde l’option « app web » activée. (iPhone plus ancien : Partager est visible tout de suite.)';
function iosCard() {
  if (!isIOS()) return ''; const data = hasData(), li = l => `<ol class="ioss">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  if (isApp()) return data || DB.settings.iosNew ? '' : `<div class="card"><h3>Tu utilisais déjà PAO dans Safari ?</h3><p class="small muted">Ici, l’appli démarre vide. Récupère tes séances avec ta sauvegarde.</p><div class="row"><button class="btn primary" data-a="iosRestore">Restaurer ma sauvegarde</button><button class="btn" data-a="iosNew">Je débute</button></div></div>`;
  if ((DB.settings.iosSnooze || 0) > Date.now()) return '';
  const why = 'Safari peut effacer les données d’un site que tu n’as pas ouvert pendant 7 jours d’utilisation.', saved = DB.lastBackup && Date.now() - DB.lastBackup < 864e5;
  return `<div class="card hl"><h3>${data ? 'Protège tes séances' : 'D’abord, installe PAO'}</h3><p class="small muted">${why} D’après Apple, une appli installée sur l’écran d’accueil n’est pas concernée.</p>${data ?
    li([`<button class="btn sm ${saved ? '' : 'primary'}" data-a="exportAll">${saved ? '✓ Sauvegardé' : 'Sauvegarder'}</button> puis « Enregistrer dans Fichiers ».`, IOS_ADD, 'Ouvre PAO avec la nouvelle icône : elle démarre vide. Touche « Restaurer ma sauvegarde ».']) :
    li([IOS_ADD, 'Ouvre PAO avec la nouvelle icône et commence là-bas.'])}<button class="btn sm ghost" data-a="iosLater">Plus tard</button></div>`;
}
/* une seule carte à la fois : celle-ci propose déjà la sauvegarde */
backupCard = (base => p => iosCard() || base(p))(backupCard);
Object.assign(A, {
  iosLater: () => { DB.settings.iosSnooze = Date.now() + 7 * 864e5; save(); render(); },
  iosNew: () => { DB.settings.iosNew = 1; save(); render(); },
  iosRestore: () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,.txt,application/json,text/plain'; f.id = 'iosFile'; f.style.display = 'none'; const old = $('#iosFile'); if (old) old.remove();
    f.onchange = () => { const x = f.files[0]; f.remove(); if (!x) return; const r = new FileReader(); r.onload = () => handleImport(r.result, 'all'); r.readAsText(x); }; document.body.append(f); f.click();
  },
});
installHelp = (base => () => base().replace('Elle s’ouvre ensuite en plein écran, comme une appli.', 'Elle s’ouvre ensuite en plein écran, comme une appli. <b>Elle démarre vide</b> : exporte d’abord une sauvegarde ici, puis importe-la dans l’appli installée.<br>Pourquoi l’installer : Safari peut effacer les données d’un site pas ouvert pendant 7 jours d’utilisation, mais pas celles d’une appli de l’écran d’accueil (WebKit, « Full Third-Party Cookie Blocking and More », 2020).'))(installHelp);
/* demande au navigateur de garder les données si le téléphone manque de place ; pas sur Firefox, qui ouvrirait une question (MDN) */
function askPersist() { try { if (hasData() && !/Firefox|FxiOS/.test(navigator.userAgent) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { } }

/* ================= Séances plus légères ================= */
/* Une fois la séance finie, on enlève ce qui ne sert qu’à l’écran de séance (consigne automatique, étiquette de phase, copie de la charge prévue) et les champs vides.
   Tout ce que tu as saisi reste, et les calculs donnent le même résultat. L’appli lit aussi bien les séances d’avant que les allégées. */
function thin(s) {
  let n = 0; const rm = (o, k) => { if (k in o) { delete o[k]; n++; } };
  (s.exercises || []).forEach(e => {
    ['open', 'bwLow', 'bwOver', 'onBar'].forEach(k => rm(e, k)); ['ss', 'fixed', 'tempo'].forEach(k => { if (!e[k]) rm(e, k); });
    if (e.presc) { ['note', 'tag', 'last', 'up', 'rest0'].forEach(k => rm(e.presc, k)); if (!e.presc.tempo) rm(e.presc, 'tempo'); }
    (e.sets || []).forEach(x => { rm(x, 'tkg'); if (x.type === 'warm') { rm(x, 'trep'); if (x.rpe == null) rm(x, 'rpe'); } if (!x.tempo && !e.tempo) rm(x, 'tempo'); }); // « tempo libre » sur une série d’un exercice à tempo imposé : à garder
  });
  return n;
}
const thinAll = () => Object.values(DB.profiles).reduce((a, p) => a + (p.sessions || []).reduce((b, s) => b + thin(s), 0), 0);
finSave = (base => function () { const n = P().sessions.length; base(); if (P().sessions.length === n) return; if (thinAll()) save(); askPersist(); })(finSave);
memCheck = (base => function () { if (thinAll()) save(); base(); askPersist(); })(memCheck);
