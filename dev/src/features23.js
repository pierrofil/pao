/* PAO v3.9 — séance oubliée ouverte, mémoire du téléphone pleine */
'use strict';

/* ================= Séance oubliée ouverte ================= */
/* Sans ça, une séance finie à 18 h et fermée le lendemain comptait 14 h : durée, charge de Foster et récupération fausses. Les deux seuils sont des choix de l’appli. */
const FORGOT_MS = 30 * 6e4, CUT_MS = 2 * 36e5;
/* temps écoulé, hors pauses, depuis la dernière série validée (0 si inconnue : séance commencée avant la v3.9) */
const sessIdle = s => s.lastAt ? Math.max(0, sessElapsed(s) - s.lastEl) : 0;
function sessForgot(s) { return sessIdle(s) > FORGOT_MS; }
function lastTxt(s) {
  const t = new Date(s.lastAt), iso = new Date(s.lastAt - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  return `${iso === todayISO() ? '' : relDay(iso) + ' '}à ${t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}
function forgotCard(s) {
  return `<div class="card hl"><h2>Séance pas terminée</h2><p class="muted small">${esc(s.name)} · dernière série validée ${lastTxt(s)}.</p><div class="row"><button class="btn primary" style="flex:1" data-a="finishSession">Terminer</button><button class="btn" style="flex:1" data-a="resumeSession">Reprendre</button></div></div>`;
}
/* reprise après une très longue coupure : elle compte comme une pause */
setDone = (base => function (ei, si) {
  const s = DB.draft, idle = sessIdle(s), st = s.exercises[ei].sets[si], cut = !st.done && idle > CUT_MS;
  if (!st.done) { if (cut) s.pausedTotal = (s.pausedTotal || 0) + idle; s.lastAt = Date.now(); s.lastEl = sessElapsed(s); }
  base(ei, si);
  if (cut) toast(`Coupure de ${Math.round(idle / 36e5)} h : pas comptée dans la durée`);
})(setDone);

/* ================= Mémoire du téléphone ================= */
/* La limite dépend du navigateur (5 Mio par site d’après MDN, sans dire comment c’est compté) : on la mesure en écrivant un bloc d’essai, effacé aussitôt. */
const PROBE = 'pao_probe', MEM_FROM = 1e6, MEM_ROOM = 5e5;
const memFull = () => { try { return !!localStorage.getItem(STORE_KEY); } catch (e) { return false; } }; // des données sont là : le stockage marche, il est plein
function memCheck() {
  UI.memLow = false; const n = JSON.stringify(DB).length; if (n < MEM_FROM) return;
  try { localStorage.setItem(PROBE, '’'.repeat(MEM_ROOM)); } catch (e) { UI.memLow = memFull(); }
  try { localStorage.removeItem(PROBE); } catch (e) { }
}
const memTip = 'Fais une sauvegarde, puis supprime les profils dont tu n’as plus besoin (Profil → Installer, sources et suppression).';
const memBtn = '<div class="row" style="margin-top:8px"><button class="btn sm primary" data-a="exportAll">Sauvegarder</button></div>';
function memAlert() {
  if (!STORAGE_OK) return `<div class="alert bad"><span class="ic">!</span><div>${memFull() ? `<b>Mémoire pleine : tes derniers changements ne sont pas enregistrés.</b> Ne ferme pas l’appli. ${memTip}${memBtn}` : 'Ce navigateur bloque le stockage : tes données seront perdues à la fermeture. Héberge l’appli (onglet Profil → Installer) ou exporte régulièrement.'}</div></div>`;
  return UI.memLow ? `<div class="alert warn"><span class="ic">!</span><div><b>La mémoire de PAO est presque pleine.</b> ${memTip}${memBtn}</div></div>` : '';
}
finSave = (base => function () {
  const n = P().sessions.length; base(); const h = $('#modal .sheet h2'); if (STORAGE_OK || !h || P().sessions.length === n) return;
  h.textContent = 'Séance pas encore enregistrée'; h.insertAdjacentHTML('afterend', memAlert());
})(finSave);
setTimeout(() => { memCheck(); if (UI.memLow && UI.tab === 'home' && !UI.sessionOpen) render(); }, 1500);
