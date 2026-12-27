/* PAO v3.13 — difficulté de la séance notée en un appui (ou le lendemain), programme plus court à créer, RPE expliqué en séance */
'use strict';

/* ================= Difficulté de la séance ================= */
/* Sans cette note, la charge de Foster (note × minutes) reste vide. Notée environ 24 h après, elle reste très proche de celle notée à 30 min (Scantlebury 2018 : r = 0,98 ;
   Christen 2016 : pas de différence entre 5 min et 24 h). À 72 h, l’erreur devient trop grande (35 %) : on ne demande donc plus après le lendemain.
   « Le lendemain » en jour de calendrier : choix de l’appli. */
const rpeScale = (cur, input) => `<div class="scale s11">${FOSTER.map((l, i) => input ? `<label class="rb"><input type="radio" name="srpe" value="${i}" data-f="finRPE" aria-label="${i}, ${l}"><span>${i}</span></label>` : `<button class="${cur === i ? 'on' : ''}" data-a="lateRPE" data-v="${i}" aria-label="${i}, ${l}">${i}</button>`).join('')}</div>`;
const RPE_KEYS = '2 facile · 3 modéré · 5 dur · 7 très dur · 10 maximal';
const finRPE = () => `<div class="field"><span>Difficulté de toute la séance (0 à 10)</span>${rpeScale(null, 1)}<div class="small rpl" id="finRPEl" aria-live="polite">${RPE_KEYS}</div>
  <p class="tiny dim" style="margin:6px 0 0">L’idéal : environ 30 min après la fin.${hideHome('rpe') ? '' : ' Tu peux enregistrer maintenant et la noter plus tard : l’accueil te la demande jusqu’à demain.'}</p></div>`;
document.addEventListener('change', e => { if (e.target.dataset.f === 'finRPE') { const l = $('#finRPEl'); if (l) l.innerHTML = `<b>${e.target.value} : ${FOSTER[+e.target.value].toLowerCase()}</b>`; } });

HOME_B.rpe = 'Difficulté de la dernière séance';
/* dernière séance de muscu, faite aujourd’hui ou hier, sans note. Pas pour la fiche d’un coaché reçue par fichier : c’est à lui de répondre. */
function lateRpe(p) {
  const s = (p.sessions || [])[(p.sessions || []).length - 1]; if (!s || hideHome('rpe') || p.syncAt || DB.draft) return null;
  if (UI.rpeOk === s.id) return s;
  return s.srpe == null && !s.express && num(s.min) > 0 && s.d >= addDaysISO(todayISO(), -1) && s.d <= todayISO() && DB.settings.rpeSkip !== s.id ? s : null;
}
function rpeCard(p) {
  const s = lateRpe(p); if (!s) return ''; const ok = s.srpe != null, when = s.d === todayISO() ? 'aujourd’hui' : 'hier';
  return `<div class="card" id="rpeCard"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><h3>${ok ? '✓ C’est noté' : 'Ta séance, c’était dur ?'}</h3><div class="small muted">${esc(s.name)} · ${when} · ${num(s.min)} min</div></div><button class="btn sm ghost" data-a="rpeSkip">${ok ? 'OK' : 'Passer'}</button></div>
    ${rpeScale(ok ? s.srpe : null)}<div class="small rpl">${ok ? `<b>${s.srpe} : ${FOSTER[s.srpe].toLowerCase()}</b><span class="muted"> · charge ${s.srpe * num(s.min)}, visible dans Suivi → Charge</span>` : RPE_KEYS}</div></div>`;
}
Object.assign(A, {
  lateRPE: el => { const p = P(), s = lateRpe(p), v = +el.dataset.v; if (!s || !FOSTER[v]) return; s.srpe = v; s.mvAt = Date.now(); UI.rpeOk = s.id; save(); const y = scrollY; render(); scrollTo(0, y); }, // mvAt : la séance corrigée repart chez le coach
  rpeSkip: () => { const s = lateRpe(P()); if (s && s.srpe == null) { DB.settings.rpeSkip = s.id; save(); } UI.rpeOk = null; const y = scrollY; render(); scrollTo(0, y); },
});

/* ================= Créer un programme : l’essentiel d’abord ================= */
/* Les réglages fins sont déjà bien réglés : repliés pour un premier programme, ouverts pour ceux qui les connaissent. Rien n’est retiré. */
const wizOld = p => !!(p.program || (p.archives || []).length || (p.sessions || []).length);
const isRunG = w => !!(GOALS[w.goal].run || GOALS[w.goal].hyrox);
function wizSports(w) {
  const l = [['course', 'Course'], ['hyrox', 'HYROX'], ['natation', 'Natation'], ['velo', 'Vélo']].map(([k, t]) => [t, (w.cardio[k] || []).length]).concat([['Mobilité', (w.mobility || []).length]]).filter(x => x[1]);
  return l.length ? l.map(([t, n]) => `${t} ${n} j`).join(' · ') : 'Facultatif : course, natation, vélo, mobilité';
}
const wizFine = w => `${PERIODS[w.periodization].label.replace(' (recommandé)', '')} · ${w.weeks} semaines · ${w.deloadEvery ? `décharge toutes les ${w.deloadEvery} semaines` : 'sans décharge'}`;
const wizSum = w => `<b>${esc(GOALS[w.goal].label)}</b> · ${LEVELS[w.level]}<br>${w.weekdays.length} séance${w.weekdays.length > 1 ? 's' : ''} de ${w.duration} min : ${w.weekdays.map(i => DAYS[i].toLowerCase()).join(', ')} · ${w.weeks} semaines`;
function tidyWiz(w) {
  const p = P(), z = UI.wiz, old = wizOld(p), go = w.querySelector('[data-a=wizGo]'), cards = [...w.querySelectorAll('.card')], is = (k, d) => k in UI.open ? UI.open[k] : d;
  if (!z || !go) return;
  if (z.weekdays.length) (w.querySelector('[data-a=archives]') || go).insertAdjacentHTML('beforebegin', `<p class="small wzs" id="wizSum">${wizSum(z)}</p>`);
  if (FLAT()) return;
  const plan = cards.find(c => /^3\. Planning/.test(titleOf(c))), fine = cards.find(c => /^4\. Périodisation/.test(titleOf(c)));
  const sp = plan ? [...plan.querySelectorAll('.field')].filter(f => f.querySelector('[data-a=wizDay]:not([data-k=weekdays])')) : [];
  const f1 = fold(sp, 'wiz-sport', 'Autres sports et mobilité', wizSports(z), is('wiz-sport', old || isRunG(z) || /\d j/.test(wizSports(z)))); if (f1) f1.classList.add('in');
  if (fine) { const t = fine.querySelector('h3'); if (t) t.remove(); fold([fine], 'wiz-fine', '4. Réglages fins', wizFine(z) + (old ? '' : '. Déjà réglé pour toi : tu peux laisser comme ça.'), is('wiz-fine', old)); }
}

/* ================= Le RPE expliqué là où on le note ================= */
const RPE_ROWS = [['10', 'aucune'], ['9', '1'], ['8', '2'], ['7', '3'], ['5 et 6', '4 à 6']];
const RPE_NEW = 6; // premières séances où le rappel est écrit en toutes lettres : choix de l’appli
function rpeHelp(ei) {
  const e = DB.draft && DB.draft.exercises[ei], r = e && !e.presc.unit && e.presc.rpe, on = l => r && l.split(' et ').some(x => +x === Math.floor(r));
  openModal(`<h2>Le RPE, c’est quoi ?</h2><p>Une note d’effort sur 10. À la fin de ta série, demande-toi : <b>combien de reps propres j’aurais encore pu faire ?</b></p>
    <table class="t rpt"><tr><th>RPE</th><th>Reps encore possibles</th></tr>${RPE_ROWS.map(([a, b]) => `<tr class="${on(a) ? 'on' : ''}"><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table>
    ${r ? `<p class="small"><b>${esc(EX[e.ex].n)}</b> : vise RPE ${fmt(r)}, soit environ ${rirTxt(r)} en réserve.</p>` : ''}
    <p class="small muted">Un demi-point (7,5) : tu hésites entre deux. Se tromper au début est normal, ça s’améliore avec la pratique. PAO se sert de ta note pour régler les charges suivantes.</p>
    <p class="src">${esc(SOURCES.zourdos2016)}</p><button class="btn primary block" data-a="closeModal">Compris</button>`);
}
A.rpeHelp = el => rpeHelp(+el.dataset.v);
renderSession = (base => function () {
  const r = base.apply(this, arguments), s = DB.draft; if (!s || !UI.sessionOpen) return r;
  const seen = (P().sessions || []).length < RPE_NEW;
  document.querySelectorAll('#session .exc').forEach((c, ei) => {
    const e = s.exercises[ei]; if (!e || c.classList.contains('mini')) return;
    const h = [...c.querySelectorAll('.srow.hdr>span')].find(x => x.textContent.trim() === 'RPE'); if (!h) return;
    h.innerHTML = `<button class="rph" data-a="rpeHelp" data-v="${ei}" aria-label="RPE : explication">RPE <i>?</i></button>`;
    if (seen && c.classList.contains('now') && e.presc.rpe) { const row = c.querySelector('.rtc'); if (row) row.insertAdjacentHTML('beforeend', `<button class="btn sm" data-a="rpeHelp" data-v="${ei}">RPE ${fmt(e.presc.rpe)} = ${rirTxt(e.presc.rpe)} en réserve</button>`); }
  });
  return r;
})(renderSession);

render = (base => function () {
  if (UI.tab !== 'home') UI.rpeOk = null;
  base(); const w = $('#view .wrap'), p = P(); if (w && UI.tab === 'prog' && (UI.wiz || !p.program)) tidyWiz(w);
})(render);
FIND.push({ i: '📏', t: 'C’est quoi, le RPE ?', s: 'La note d’effort d’une série', go: ['rpeHelp', { v: -1 }], w: 'effort reserve rir debutant aide mot' });
