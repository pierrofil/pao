/* PAO v3.15 — grand format en séance : une série à la fois, activé par la personne (DB.settings.big) */
'use strict';

/* Ce n’est qu’un affichage : les champs, la validation (setDone), le repos et l’adaptation des charges sont ceux de la liste, qui reste dessous, masquée.
   UI.bigOff : liste affichée pour cette séance. UI.bigEx : exercice choisi { id, ei, pin }. UI.bigLast : dernière série validée. UI.bigMore : carte complète ouverte. */
const bigOn = () => !!(DB.settings.big && DB.draft && UI.sessionOpen && UI.bigOff !== DB.draft.id);
const bigOf = k => { const x = UI[k]; return x && DB.draft && x.id === DB.draft.id ? x : null; };
/* échauffement : ignoré s’il est masqué, passé, ou si les vraies séries ont commencé */
const noWarm = (s, ei) => (DB.settings.sessHide || []).includes('warm') || !!(UI.bigNoWarm || {})[s.id + ei] || s.exercises[ei].sets.some(x => x.type === 'work' && x.done);
const nextIn = (s, ei) => { const e = s.exercises[ei], nw = noWarm(s, ei), si = e ? e.sets.findIndex(x => !x.done && !(nw && x.type === 'warm')) : -1; return si < 0 ? null : { ei, si, n: e.sets.filter(x => x.done && x.type === 'work').length, w: e.sets[si].type === 'warm' ? 0 : 1 }; };
/* même ordre que la liste : une supersérie alterne ; un exercice choisi à la main passe devant */
function bigCur(s) {
  const L = blockLabels(s.exercises), blk = b => Array.from({ length: b.b - b.a + 1 }, (_, k) => nextIn(s, b.a + k)).filter(Boolean).sort((x, y) => x.w - y.w || x.n - y.n || x.ei - y.ei)[0] || null, c = bigOf('bigEx');
  if (c && L[c.ei]) { if (c.pin) return nextIn(s, c.ei) || { ei: c.ei, si: -1 }; const r = blk(L[c.ei]); if (r) return r; }
  for (let i = 0; i < s.exercises.length; i = L[i].b + 1) { const r = blk(L[i]); if (r) return r; }
  return null;
}
const bigWork = e => e.sets.filter(x => x.type === 'work');
const bigLab = (e, si) => { const x = e.sets[si], w = e.sets.filter(y => y.type === 'warm'); return x.type === 'warm' ? `Échauffement ${w.indexOf(x) + 1} sur ${w.length}` : x.type === 'drop' ? 'Série dégressive' : x.type === 'rp' ? 'Rest-pause' : `Série ${bigWork(e).indexOf(x) + 1} sur ${bigWork(e).length}`; };
const bigSet = (e, x) => { const ex = EX[e.ex], t = setTxt({ ...x, rpe: null }, ex, e.presc, P()); return t === String(x.reps) ? t + (x.reps > 1 ? ' reps' : ' rep') : t; };
function bigTabs(s, cur) {
  const L = blockLabels(s.exercises);
  return `<div class="bgt" role="group" aria-label="Exercices">${s.exercises.map((e, i) => { const ok = !nextIn(s, i); return `<button class="${cur && cur.ei === i ? 'on' : ''} ${ok ? 'ok' : ''}" data-a="bigGo" data-v="${i}" aria-label="${L[i].lab}, ${esc(EX[e.ex].n)}${ok ? ', fini' : ''}" ${cur && cur.ei === i ? 'aria-current="true"' : ''}>${ok ? '✓' : L[i].lab}</button>`; }).join('')}</div>`;
}
/* le nom, puis les mêmes rappels que la carte (dernière fois, conseil, note perso), avec les mêmes réglages d’affichage */
function bigHead(s, ei) {
  const e = s.exercises[ei], ex = EX[e.ex], b = blockLabels(s.exercises)[ei], card = document.querySelectorAll('#session .exc')[ei], keep = ['.unit', '.exnote', '.tip', '.last'].map(q => { const n = card && card.querySelector(q); return n ? n.outerHTML : ''; }).join('');
  return `<div class="bgh"><button class="figb" data-a="exInfo" data-v="${e.ex}" aria-label="Voir le mouvement">${figSvg(ex, 0, 'figs', `data-fig="${ex.id}"`)}</button><div>${b.size > 1 ? `<div class="role main">${SS_NAME(b.size)} ${b.lab}</div>` : ''}<h2>${esc(ex.n)}</h2><div class="small muted">${rxText(e.presc, e.ex, true).replace('<br>', ' · ')}</div>${keep}</div><button class="btn sm ghost" data-a="exMenu" data-v="${ei}" aria-label="Options de l’exercice">⋯</button></div>`;
}
const pips = e => `<div class="bgp" aria-hidden="true">${bigWork(e).map(x => `<i class="${x.done ? 'ok' : bigWork(e).find(y => !y.done) === x ? 'on' : ''}"></i>`).join('')}</div>`;
const bigRow = (id, key, attr, val, st, unit, lab) => `<div class="bgn"><button data-a="bigStep" data-v="${id}" data-k="${key}" data-d="${-st}" aria-label="${lab}, moins ${fmtN(st)}">−${fmtN(st)}</button><label><input inputmode="${key === 'kg' ? 'decimal' : 'numeric'}" ${attr} value="${esc(val)}" placeholder="–" aria-label="${lab}"><span>${unit}</span></label><button data-a="bigStep" data-v="${id}" data-k="${key}" data-d="${st}" aria-label="${lab}, plus ${fmtN(st)}">+${fmtN(st)}</button></div>`;
/* reps en réserve ; le RPE visé peut tomber entre deux : les deux cases sont alors marquées, et rien à toucher si c’est juste */
function bigRpe(e, x, id) {
  const lo = (e.presc.rpe || 8) < 6 ? 5 : 6, r = x.rpe, hit = v => r != null && (r === v || (Math.abs(r - v) === .5 && !(r < lo)) || (v === lo && r < lo));
  return `<div class="bgl">Reps que tu aurais encore pu faire <button class="bgq" data-a="rpeHelp" data-v="${id.split('.')[0]}" aria-label="RPE : explication">?</button></div><div class="bgr" style="grid-template-columns:repeat(${11 - lo},1fr)">${Array.from({ length: 11 - lo }, (_, k) => lo + k).map(v => `<button class="${hit(v) ? r === v || r < lo ? 'on' : 'half' : ''}" data-a="bigRpe" data-v="${id}" data-r="${v}" aria-pressed="${r === v}" aria-label="${v === 10 ? 'aucune' : 10 - v}${v === lo ? ' ou plus' : ''} en réserve, RPE ${v}">${10 - v}${v === lo ? '+' : ''}<small>RPE ${v}</small></button>`).join('')}</div>`;
}
function bigSetView(s, c) {
  const e = s.exercises[c.ei], ex = EX[e.ex], x = e.sets[c.si], id = `${c.ei}.${c.si}`, card = document.querySelectorAll('#session .exc')[c.ei], q = k => card && card.querySelector(k), ps = e.presc;
  const kg = q(`[data-set="${id}"][data-k=kg]`), bw = q(`[data-bw="${id}"]`), ball = ex.load === 'medball', timed = !!q(`[data-a=workTimer][data-v="${id}"]`), u = uTxt(ps, ex).trim(), li = loadInfo(ex, P()), st = u ? 5 : 1; let h = '';
  if (ball) h += ballBar(e, c.ei); else if (kg) h += bigRow(id, 'kg', `data-set="${id}" data-k="kg"`, x.kg == null ? '' : fmtN(x.kg), kgStep(ex, P()), li.n === 2 ? 'kg × 2' : 'kg', 'Charge');
  else if (bw) h += bigRow(id, 'kg', `data-bw="${id}"`, x.kg ? fmtN(Math.abs(x.kg)) : '', 1.25, e.bwMode === 'lest' ? 'kg de lest' : 'kg d’aide', e.bwMode === 'lest' ? 'Lest' : 'Aide');
  h += bigRow(id, 'reps', `data-set="${id}" data-k="reps"`, x.reps ?? '', st, u === 's' ? 's' : u || (ps.plyo ? 'contacts' : ex.uni ? 'reps par côté' : 'reps'), u === 's' ? 'Durée' : u === 'm' ? 'Distance' : 'Reps');
  if (q(`select[data-set="${id}"][data-k=rpe]`)) h += bigRpe(e, x, id);
  const w = x.type === 'warm';
  return `<div class="bgc"><h3><span class="bgnm">${esc(ex.n)}</span>${bigLab(e, c.si)}</h3>${w ? '' : pips(e)}${adjTxt(e, x)}${h}
    ${timed ? `<button class="bgo" data-a="workTimer" data-v="${id}">▶ Lancer le chrono</button><button class="btn block" style="margin-top:8px" data-a="setDone" data-v="${id}">✓ Déjà fait</button>` : `<button class="bgo" data-a="setDone" data-v="${id}">✓ ${w ? 'Échauffement fait' : 'Série faite'}</button>`}
    ${w ? `<button class="btn ghost block" style="margin-top:8px" data-a="bigSkip" data-v="${c.ei}">Passer l’échauffement</button>` : ''}</div>`;
}
const bigClock = () => { const l = Math.max(0, Math.round((TIMER.end - Date.now()) / 1000)); return `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; };
function bigRest(s, c) {
  const L = bigOf('bigLast'), le = L && s.exercises[L.ei], lx = le && le.sets[L.si], work = TIMER.mode === 'work', rec = lx && lx.done ? liveRec(le) : null, e = c && c.si >= 0 ? s.exercises[c.ei] : null, x = e && e.sets[c.si];
  return `<div class="bgc bgrest"><div class="bgl" id="bigLbl">${work ? TIMER.label : 'Repos'}</div><div class="bgk" id="bigClk" role="timer">${bigClock()}</div><div class="bgbar"><i id="bigBar"></i></div>
    ${work ? '<button class="btn block" data-a="timerStop">Arrêter</button>' : `<div class="row" style="flex-wrap:nowrap"><button class="btn" style="flex:1" data-a="timerAdd" data-v="-15">−15 s</button><button class="btn" style="flex:1" data-a="timerAdd" data-v="15">+15 s</button></div><button class="bgo" style="margin-top:8px" data-a="timerStop">Je reprends</button>`}</div>
    ${rec && rec.si === L.si ? `<div class="recl">${recLine(rec, EX[le.ex])}</div>` : ''}
    ${work ? '' : `<div class="bgc bgnx">${x ? `<div class="bgl">${L && c.ei !== L.ei ? 'Ensuite' : 'Prochaine série'}</div><b>${esc(EX[e.ex].n)}</b><div class="small muted">${bigLab(e, c.si)}</div><div class="bgs">${bigSet(e, x)}</div>${adjTxt(e, x)}` : '<div class="bgl">C’était la dernière série</div>'}</div>
    ${lx && lx.done ? `<button class="btn ghost block" data-a="bigUndo">↩ Corriger : ${bigSet(le, lx)}${lx.rpe ? ` · RPE ${fmtN(lx.rpe)}` : ''}</button>` : ''}`}`;
}
function bigDone(s, ei) {
  const e = s.exercises[ei];
  return `<div class="bgc" style="text-align:center"><h3>Exercice fini ✓</h3><p>${e.sets.filter(x => x.done && x.type !== 'warm').map(x => `${bigSet(e, x)}${x.rpe ? ` @${fmtN(x.rpe)}` : ''}`.replace(/ /g, '\u00a0')).join('<br>')}</p>${bigAll(s) ? '' : '<button class="bgo" data-a="bigBack">Continuer la séance</button>'}<button class="btn block" style="margin-top:8px" data-a="bigFix" data-v="${ei}">Corriger une série</button></div>`;
}
const bigAll = s => s.exercises.every((_, i) => !nextIn(s, i));
function bigDraw() {
  const box = $('#session'), on = bigOn(); box.classList.toggle('bigm', on); const old = $('#bigv'); if (old) old.remove(); if (!on) return;
  const s = DB.draft, c = bigCur(s), run = $('#timerbar').classList.contains('on'), all = !c, first = box.querySelector('.exc'), v = document.createElement('div'); v.id = 'bigv';
  const more = !run && c && UI.bigMore === s.id + c.ei; box.classList.toggle('bigend', all);
  document.querySelectorAll('#session .exc').forEach((n, i) => n.classList.toggle('bigshow', !!more && i === c.ei));
  v.innerHTML = bigTabs(s, c) + (run ? bigRest(s, c) : all ? `<div class="bgc" style="text-align:center"><h3>Toutes les séries sont faites 👏</h3><p class="small muted">${sessStats(s, P()).sets} séries, ${tonTxt(sessStats(s, P()).ton)} soulevés. Une note à garder ? Écris-la ci-dessous.</p><button class="bgo" data-a="finishSession">Terminer la séance</button></div>`
    : c.si < 0 ? bigHead(s, c.ei) + bigDone(s, c.ei) : bigHead(s, c.ei) + bigSetView(s, c)) + (run || all ? '' : `<button class="btn ghost block" style="margin:8px 0" data-a="bigMore" data-v="${c.ei}" aria-expanded="${!!more}">${more ? 'Masquer les réglages' : 'Tous les réglages de l’exercice'}</button>`);
  if (first) first.before(v); else box.querySelector('.wrap:last-of-type').prepend(v);
  const f = box.querySelector('.sfoot .in'); if (f) f.innerHTML = `<button class="btn" style="flex:1" data-a="bigList" aria-label="Voir toute la séance">☰ La liste</button><button class="btn" style="flex:1" data-a="finishSession">Terminer</button>`;
  if (run) bigTick();
  if (box.dataset.big !== s.id) { box.dataset.big = s.id; bigTop(); } // à l’ouverture
}
function bigTick() { const k = $('#bigClk'); if (!k) return; const l = Math.max(0, (TIMER.end - Date.now()) / 1000), t = $('#bigLbl'); k.textContent = l < .5 && TIMER.mode === 'rest' ? 'Go !' : bigClock(); if (t) t.textContent = TIMER.label; const b = $('#bigBar'); if (b) b.style.width = `${TIMER.total ? clamp((1 - l / TIMER.total) * 100, 0, 100) : 0}%`; }
/* en haut ; sur un petit écran, assez bas pour que le gros bouton soit visible */
const bigTop = () => { const b = $('#session'), g = $('#bigv .bgo'), f = b.querySelector('.sfoot'); b.scrollTop = 0; if (g && f) b.scrollTop = Math.max(0, g.getBoundingClientRect().bottom + 10 - f.getBoundingClientRect().top); };

renderSession = (base => function () {
  const r = base.apply(this, arguments), s = DB.draft; if (!s || !UI.sessionOpen) { const b = $('#session'); b.classList.remove('bigm', 'bigend'); delete b.dataset.big; return r; }
  bigDraw(); if (bigOn()) return r;
  const w = [...document.querySelectorAll('#session>.wrap')].pop(); if (!w) return r;
  if (DB.settings.big) w.insertAdjacentHTML('afterbegin', '<button class="btn block" style="margin:10px 0" data-a="bigBackTo">Revenir au grand format</button>');
  else if (!('big' in DB.settings) && !FLAT() && (P().sessions || []).length) w.insertAdjacentHTML('afterbegin', '<div class="card bgask"><b>Nouveau : le grand format</b><p class="small muted">Une série à la fois, gros chiffres, repos en plein écran. Tu peux revenir à la liste quand tu veux.</p><div class="row"><button class="btn sm primary" data-a="bigSet" data-v="1">Essayer</button><button class="btn sm" data-a="bigSet" data-v="0">Non merci</button></div></div>');
  return r;
})(renderSession);
startTimer = (base => function () { base.apply(this, arguments); if (bigOn()) { bigDraw(); bigTop(); } })(startTimer);
stopTimer = (base => function () { const on = $('#timerbar').classList.contains('on'); base.apply(this, arguments); if (on && bigOn()) { bigDraw(); bigTop(); } })(stopTimer);
tickTimer = (base => function () { base.apply(this, arguments); if (bigOn()) bigTick(); })(tickTimer);
setDone = (base => function (ei, si) {
  const s = DB.draft, x = s.exercises[ei].sets[si], was = x.done; if (!was) { UI.bigLast = { id: s.id, ei, si }; if (bigOf('bigEx')) UI.bigEx = { id: s.id, ei, pin: false }; }
  base(ei, si); if (!bigOn()) return;
  if (bigAll(s) && TIMER.mode === 'rest') stopTimer(); // plus rien à attendre
  bigTop();
})(setDone);
/* un champ existe en double (grand format et carte complète) : ils restent d’accord */
['input', 'change'].forEach(t => document.addEventListener(t, e => {
  const k = e.target.dataset && (e.target.dataset.set || e.target.dataset.bw); if (!k || !bigOn() || !e.target.closest('#session')) return; const key = e.target.dataset.k, v = num(e.target.value), big = e.target.closest('#bigv');
  document.querySelectorAll(`#session [data-set="${k}"],#session [data-bw="${k}"]`).forEach(i => { if (i !== e.target && i.dataset.k === key) i.value = v == null ? '' : i.closest('#bigv') ? fmtN(v) : v; });
  if (t === 'change' && !big) bigDraw();
}));

Object.assign(A, {
  workTimer: (base => function (el) { base.call(A, el); if (bigOn()) { bigDraw(); bigTop(); } })(A.workTimer),
  bigGo: el => { UI.bigEx = { id: DB.draft.id, ei: +el.dataset.v, pin: true }; bigDraw(); bigTop(); },
  bigBack: () => { UI.bigEx = null; bigDraw(); bigTop(); },
  bigStep: el => { const [ei, si] = el.dataset.v.split('.'), k = el.dataset.k, i = $(`#bigv input[data-set="${ei}.${si}"][data-k=${k}]`) || (k === 'kg' && $(`#bigv input[data-bw="${ei}.${si}"]`)); if (!i) return; i.value = fmtN(Math.max(0, (num(i.value) || 0) + +el.dataset.d)); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); },
  bigRpe: el => { const [ei, si] = el.dataset.v.split('.').map(Number), x = DB.draft.exercises[ei].sets[si]; x.rpe = +el.dataset.r; x.rpeSet = true; save(); const y = $('#session').scrollTop; bigDraw(); $('#session').scrollTop = y; const i = $(`#session .exc select[data-set="${ei}.${si}"]`); if (i) i.value = x.rpe; },
  bigSkip: el => { (UI.bigNoWarm = UI.bigNoWarm || {})[DB.draft.id + el.dataset.v] = 1; stopTimer(); bigDraw(); bigTop(); },
  bigUndo: () => { const L = bigOf('bigLast'), x = L && DB.draft.exercises[L.ei].sets[L.si]; if (!x || !x.done) return; stopTimer(); UI.bigEx = { id: DB.draft.id, ei: L.ei, pin: true }; setDone(L.ei, L.si); },
  bigMore: el => { const k = DB.draft.id + el.dataset.v; UI.bigMore = UI.bigMore === k ? null : k; const y = $('#session').scrollTop; bigDraw(); $('#session').scrollTop = y; },
  bigFix: el => { const k = DB.draft.id + el.dataset.v; UI.exOpen[k] = true; UI.bigMore = k; UI.bigEx = { id: DB.draft.id, ei: +el.dataset.v, pin: true }; renderSession(); },
  bigList: () => { UI.bigOff = DB.draft.id; renderSession(); bigTop(); },
  bigBackTo: () => { UI.bigOff = null; renderSession(); bigTop(); },
  bigSet: el => { DB.settings.big = el.dataset.v === '1'; UI.bigOff = null; save(); closeModal(); if (UI.sessionOpen) { renderSession(); bigTop(); } else render(); toast(DB.settings.big ? 'Grand format activé' : 'Tu gardes la liste. Le grand format reste dans Profil → Apparence'); },
  sessionMenu: (base => function (el) { base.call(A, el); const o = $('#modal .opts'); if (o) o.insertAdjacentHTML('afterbegin', `<button class="opt" data-a="bigSet" data-v="${DB.settings.big ? 0 : 1}"><b>${DB.settings.big ? 'Couper le grand format' : 'Grand format'}</b><small>${DB.settings.big ? 'Revenir à la liste pour toutes les séances' : 'Une série à la fois, gros chiffres'}</small></button>`); })(A.sessionMenu),
});
lookCard = (base => function () { return base().replace('<h3>Écran de séance</h3></div>', `<h3>Écran de séance</h3></div><label class="chk"><input type="checkbox" data-big="1" ${DB.settings.big ? 'checked' : ''}> <span>Grand format : une série à la fois, gros chiffres, repos en plein écran</span></label>`); })(lookCard);
document.addEventListener('change', e => { if (e.target.dataset.big) { DB.settings.big = e.target.checked; UI.bigOff = null; save(); } });
FIND.push({ i: '🔎', t: 'Grand format en séance', s: 'Une série à la fois, gros chiffres', go: ['findProf', { v: 'look' }], w: 'ecran gros plein lisible simple exercice seul' });
