/* PAO v1.8 — temps de repos gardés, tempo et temps sous tension */
'use strict';

/* ================= Tempo : descente – pause – montée – pause, en secondes (X = explosif) ================= */
const TEMPOS = ['2010', '3010', '4010', '3110', '2020', '40X0'];
const TEMPO_FREE = 3; // sans tempo choisi, on estime 3 s par rep (≈ 2-0-1-0)
const tpParts = t => String(t || '').split('').map(c => c === 'X' ? 1 : +c || 0);
const tpTxt = t => t ? String(t).split('').join('-') : 'libre';
const tpSec = t => t ? Math.max(1, tpParts(t).reduce((a, b) => a + b, 0)) : TEMPO_FREE;
/* Part du 1RM « normal » disponible avec ce tempo.
   Études : 1RM au développé couché -5,8 % à 5 s, -11,4 % à 8 s, -12,4 % à 10 s contre 2 s de descente (Wilk 2020) ;
   -6,2 % à 4 s et -9,1 % à 6 s chez des femmes (Wilk 2020b) ; -3,7 % à 4 s contre 2 s (Headley 2011).
   Règle retenue : -2 % par seconde au-delà de 2 s, plafond -13 %. Appliquer la même règle à la montée et aux pauses est une approximation de l’appli. */
function tempoFactor(t) {
  if (!t) return 1;
  const [e, a, c, b] = tpParts(t);
  return 1 - Math.min(13, 2 * (Math.max(0, e - 2) + Math.max(0, c - 2) + a + b)) / 100;
}
const setTempo = (e, x) => (x && x.tempo != null ? x.tempo : e && e.tempo) || '';
const tempoOK = (ex, ps) => ex && !ex.timed && !NOSTR.includes(ex.t) && !(ps && (ps.unit || ps.plyo || ps.power || ps.speed)) && ex.id !== 'jump_squat';
function tempoFor(ex, p, wk, profile, role) {
  if (!tempoOK(ex, p) || role === 'plyo' || role === 'power' || role === 'bal') return '';
  const own = (profile.tempoEx || {})[ex.id];
  if (own != null) return own;
  const h = profile.tempoHyp;
  if (!h || p.rMin < 6 || ex.id === 'sdt') return ''; // réglage hypertrophie : séries de 6 reps et plus ; pas le soulevé de terre au sol
  if (h !== 'prog') return h;
  if (wk && wk.phase === 'aa') return '2010'; // reprise : tempo simple
  const t = wk && wk.t != null ? wk.t : 0;
  return t < 1 / 3 ? '2010' : t < 2 / 3 ? '3010' : '4010';
}
function restFor(exId, role, auto, profile, fixed) {
  const a = (profile.restEx || {})[exId], b = fixed ? null : (profile.restRole || {})[role];
  return a || b || auto;
}
const restTxt = s => s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + s % 60 + ' s' : '') : s + ' s';

/* ================= Temps sous tension ================= */
function setTUT(e, x) {
  const ex = EX[e.ex]; if (!ex || !x.done || x.type === 'warm' || !(x.reps > 0)) return 0;
  if (ex.t === 'plyo' || (e.presc && (e.presc.plyo || e.presc.unit === 'contacts'))) return 0;
  if (e.presc && ['m', 'cal'].includes(e.presc.unit)) return 0; // en mètres : durée inconnue
  if (ex.timed || (e.presc && e.presc.unit === 's')) return x.reps;
  return x.reps * tpSec(setTempo(e, x));
}
function sessTUT(s) {
  const r = { tot: 0, est: false, mus: {} };
  s.exercises.forEach(e => {
    const ex = EX[e.ex]; if (!ex) return;
    e.sets.forEach(x => {
      const t = setTUT(e, x); if (!t) return;
      r.tot += t;
      if (!setTempo(e, x) && !(ex.timed || (e.presc && e.presc.unit === 's'))) r.est = true;
      ex.m.forEach(m => (r.mus[m] = r.mus[m] || [0, 0])[0] += t);
      ex.s.forEach(m => (r.mus[m] = r.mus[m] || [0, 0])[1] += t);
    });
  });
  return r;
}
const mmss = s => { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0'); };
function tutHTML(s) {
  const r = sessTUT(s), l = Object.entries(r.mus).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]);
  if (!l.length) return '';
  return `<h3 style="margin-top:12px">Temps sous tension par muscle</h3><table class="t"><tr><th></th><th>Muscle principal</th><th>Muscle secondaire</th></tr>${l.map(([m, [a, b]]) => `<tr><td>${MUSCLES[m]}</td><td><b>${a ? mmss(a) : '–'}</b></td><td>${b ? mmss(b) : '–'}</td></tr>`).join('')}</table>
    <p class="tiny dim">Reps × durée du tempo, hors échauffement ; en unilatéral, c’est le temps d’un seul côté.${r.est ? ' Pour les exercices sans tempo choisi, estimation à 3 s par rep.' : ''}</p>`;
}

/* ================= Réglages repos et tempo ================= */
const RESTS = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300];
function rtRefresh() { const p = P(); if (p.program) p.program.templates.forEach((t, ti) => reEst(p.program, ti)); save(); }
/* applique repos/tempo aux exercices de la séance en cours */
function rtDraft(test) {
  const s = DB.draft; if (!s) return; const p = P();
  s.exercises.forEach(e => { if (!test(e)) return; const r = restFor(e.ex, e.role, e.presc.rest0 || e.presc.rest, p, e.fixed); e.presc.rest = r; });
}
function changeTempo(e, t) {
  const p = P(), ex = EX[e.ex], old = e.tempo || ''; if (old === t) return;
  const k = tempoFactor(t) / tempoFactor(old);
  e.sets.forEach(x => { if (x.done && x.tempo == null) x.tempo = old; if (!x.done && x.type === 'work' && !x.edited && x.kg > 0 && isLoadable(ex, p)) { x.kg = roundLoad((x.raw || x.kg) * k, ex, p); if (x.raw) x.raw *= k; delete x.adj; } });
  if (e.presc.kg) e.presc.kg = roundLoad(e.presc.kg * k, ex, p);
  e.tempo = t;
}
function restModal(ei) {
  const e = DB.draft.exercises[ei], p = P(), x = UI.rt = UI.rt && UI.rt.ei === ei && UI.rt.k === 'rest' ? UI.rt : { ei, k: 'rest', v: e.presc.rest, all: false };
  openModal(`<h2>Temps de repos</h2><p class="small muted">${esc(EX[e.ex].n)}</p>
    <div class="row between" style="margin:12px 0"><button class="btn" data-a="rtStep" data-v="-15">−15 s</button><span class="hero-n" style="font-size:1.6rem">${restTxt(x.v)}</span><button class="btn" data-a="rtStep" data-v="15">+15 s</button></div>
    <div class="row">${[45, 60, 90, 120, 180, 240].map(v => `<button class="btn sm ${x.v === v ? 'primary' : ''}" data-a="rtRest" data-v="${v}">${restTxt(v)}</button>`).join('')}</div>
    ${e.fixed ? '' : `<label class="chk" style="margin-top:12px"><input type="checkbox" data-rtall="1" ${x.all ? 'checked' : ''}> Pour tous mes exercices « ${ROLE_L[e.role]} »</label>`}
    <p class="tiny dim">Ce repos est gardé pour toutes les prochaines séances. Durée conseillée par le programme : ${restTxt(e.presc.rest0 || e.presc.rest)}.</p>
    <button class="btn primary block" data-a="rtSave">Garder ce repos</button>${(p.restEx || {})[e.ex] ? '<button class="btn block" style="margin-top:8px" data-a="rtAuto">Revenir au repos par défaut</button>' : ''}`);
}
function tempoPick(t, act) {
  const [a, b, c, d] = String(t || '2010').split('');
  const sel = (i, v, l, mx, x) => `<label class="field"><span>${l}</span><select data-tp="${i}">${x ? `<option value="X" ${v === 'X' ? 'selected' : ''}>X</option>` : ''}${Array.from({ length: mx + 1 }, (_, n) => n).filter(n => !(i === 2 && n === 0)).map(n => `<option ${String(n) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  return `<div class="row">${['', ...TEMPOS].map(x => `<button class="btn sm ${(t || '') === x ? 'primary' : ''}" data-a="${act}" data-v="${x}">${x ? tpTxt(x) : 'Libre'}</button>`).join('')}</div>
    <div class="days7" style="grid-template-columns:repeat(4,1fr);margin-top:6px">${sel(0, a, 'Descente', 9)}${sel(1, b, 'Pause bas', 5)}${sel(2, c, 'Montée', 9, true)}${sel(3, d, 'Pause haut', 5)}</div>`;
}
function tempoModal(ei) {
  const e = DB.draft.exercises[ei], x = UI.rt = UI.rt && UI.rt.ei === ei && UI.rt.k === 'tempo' ? UI.rt : { ei, k: 'tempo', v: e.tempo || '' };
  const f = tempoFactor(x.v), lo = e.presc.rMin * tpSec(x.v), hi = e.presc.rMax * tpSec(x.v), dl = Math.round((tempoFactor(x.v) / tempoFactor(e.tempo) - 1) * 100);
  openModal(`<h2>Tempo</h2><p class="small muted">${esc(EX[e.ex].n)} · descente, pause en bas, montée, pause en haut (en secondes ; X = le plus vite possible). Pour un tirage, la « descente » est le retour de la charge.</p>
    ${tempoPick(x.v, 'tpSet')}
    <div class="alert info"><span class="ic">⏳</span><div>${x.v ? `${tpTxt(x.v)} : ${tpSec(x.v)} s par rep` : 'Tempo libre : estimé à 3 s par rep'}, soit environ ${lo === hi ? lo : lo + '-' + hi} s par série.<br>Charge : ${f < 1 ? `${Math.round((1 - f) * 100)} % de moins qu’à tempo normal` : 'normale'}${dl ? ` (${dl > 0 ? '+' : ''}${dl} % par rapport à maintenant)` : ''}, puis ton RPE affine.</div></div>
    ${tpSec(x.v) > 8 ? '<p class="tiny" style="color:var(--warn)">Plus de 8 s par rep : au-delà de la plage étudiée comme équivalente pour l’hypertrophie (0,5 à 8 s, Schoenfeld 2015).</p>' : ''}
    <p class="tiny dim">Ce tempo est gardé pour cet exercice aux prochaines séances.</p>
    <button class="btn primary block" data-a="tpSave">Garder ce tempo</button>${(P().tempoEx || {})[e.ex] != null ? '<button class="btn block" style="margin-top:8px" data-a="tpAuto">Suivre le réglage du programme</button>' : ''}`);
}
function rtModal() {
  const p = P(), h = p.tempoHyp || '', rr = p.restRole || {}, ids = [...new Set([...Object.keys(p.restEx || {}), ...Object.keys(p.tempoEx || {})])].filter(id => EX[id]);
  openModal(`<h2>Repos et tempo</h2><h3>Mes temps de repos</h3><div class="grid2">${['main', 'main2', 'sec', 'acc', 'core', 'plyo', 'power', 'bal', 'cond'].map(r => `<label class="field"><span>${ROLE_L[r]}</span><select data-rr="${r}"><option value="">Auto (programme)</option>${RESTS.map(v => `<option value="${v}" ${rr[r] === v ? 'selected' : ''}>${restTxt(v)}</option>`).join('')}</select></label>`).join('')}</div>
    <p class="tiny dim">« Auto » suit la phase du programme. Un repos changé pendant une séance passe avant ces réglages.</p>
    <h3 style="margin-top:14px">Tempo en hypertrophie</h3><p class="small muted">S’applique aux séries de 6 reps et plus, sauf soulevé de terre au sol, travail explosif et exercices au temps.</p>
    <div class="opts">${[['', 'Libre', 'Pas de tempo imposé'], ['prog', 'Progressif', '2-0-1-0 au début, puis 3-0-1-0 et 4-0-1-0 au fil de la phase'], ['3010', '3-0-1-0', '4 s par rep, charge ≈ -2 %'], ['4010', '4-0-1-0', '5 s par rep, charge ≈ -4 %']].map(([v, l, d]) => `<button class="opt ${h === v ? 'on' : ''}" data-a="tpHyp" data-v="${v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>
    <details class="data"><summary>Ce que disent les études</summary><p class="small muted">Ralentir n’est pas supérieur en soi : la prise de muscle est similaire entre 0,5 et 8 s par rep quand les séries vont à l’échec (Schoenfeld 2015). L’intérêt du tempo est de contrôler le mouvement, de travailler avec moins de charge et d’avoir un repère stable pour progresser. Compare toujours tes charges à tempo égal.</p><p class="small muted">Baisse de charge : environ 2 % par seconde ajoutée au-delà de 2 s de descente, d’après des tests de 1RM au développé couché. Pour la montée, les pauses et les autres exercices, c’est une approximation ; ton RPE la corrige.</p>${['schoenfeld2015', 'wilk2020', 'wilk2020b', 'headley2011'].map(k => `<div class="src">${esc(SOURCES[k])}</div>`).join('')}</details>
    ${ids.length ? `<h3 style="margin-top:14px">Réglages par exercice</h3><div class="list">${ids.map(id => `<div class="it"><div><b>${esc(EX[id].n)}</b><div class="tiny dim">${[(p.restEx || {})[id] ? 'repos ' + restTxt(p.restEx[id]) : '', (p.tempoEx || {})[id] != null ? 'tempo ' + tpTxt(p.tempoEx[id]) : ''].filter(Boolean).join(' · ')}</div></div><button class="btn sm" data-a="rtReset" data-v="${id}">Effacer</button></div>`).join('')}</div>` : ''}
    <button class="btn primary block" style="margin-top:12px" data-a="closeModal">Terminé</button>`);
}
function rtKeep(fn) { const y = (document.querySelector('#modal .sheet') || {}).scrollTop || 0; fn(); const s = document.querySelector('#modal .sheet'); if (s) s.scrollTop = y; }
function rtCard(p) {
  const n = Object.keys(p.restRole || {}).length + Object.keys(p.restEx || {}).length, h = p.tempoHyp;
  return `<div class="card"><div class="row between"><div><h3>Repos et tempo</h3><div class="small muted">Repos : ${n ? 'personnalisés' : 'automatiques'} · Tempo : ${h === 'prog' ? 'progressif' : tpTxt(h)}</div></div><button class="btn sm" data-a="rtOpen">Régler</button></div></div>`;
}
/* chips dans la carte d’exercice */
function rtChips(e, ei) {
  const ex = EX[e.ex];
  return `<div class="row rtc"><button class="btn sm" data-a="restEdit" data-v="${ei}">⏱ Repos ${restTxt(e.presc.rest)}</button>${tempoOK(ex, e.presc) ? `<button class="btn sm" data-a="tempoEdit" data-v="${ei}">⏳ Tempo ${tpTxt(e.tempo)}</button>` : ''}${e.tempo && tempoOK(ex, e.presc) ? `<button class="btn sm" data-a="metro" data-v="${ei}">▶ Métronome</button>` : ''}</div>`;
}
function rtShare(pr, p) { // réglages transmis avec le programme
  const ids = new Set(pr.templates.flatMap(t => t.slots.map(s => s.ex))), f = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.has(k)));
  return { h: p.tempoHyp || '', r: p.restRole || {}, x: f(p.restEx), t: f(p.tempoEx) };
}
function rtApply(d, p) {
  if (!d) return;
  p.tempoHyp = d.h || ''; p.restRole = Object.assign({}, d.r); p.restEx = Object.assign({}, p.restEx, d.x); p.tempoEx = Object.assign({}, p.tempoEx, d.t);
}
Object.assign(A, {
  rtOpen: () => rtModal(),
  restEdit: el => { UI.rt = null; restModal(+el.dataset.v); },
  tempoEdit: el => { UI.rt = null; tempoModal(+el.dataset.v); },
  rtStep: el => { UI.rt.v = clamp(UI.rt.v + (+el.dataset.v), 15, 600); restModal(UI.rt.ei); },
  rtRest: el => { UI.rt.v = +el.dataset.v; restModal(UI.rt.ei); },
  rtSave: () => {
    const x = UI.rt, e = DB.draft.exercises[x.ei], p = P();
    if (x.all) { p.restRole = p.restRole || {}; p.restRole[e.role] = x.v; DB.draft.exercises.forEach(y => { if (y.role === e.role && p.restEx) delete p.restEx[y.ex]; }); rtDraft(y => y.role === e.role); }
    else { p.restEx = p.restEx || {}; p.restEx[e.ex] = x.v; rtDraft(y => y.ex === e.ex); }
    UI.rt = null; rtRefresh(); closeModal(); renderSession(); toast('Repos gardé : ' + restTxt(x.v));
  },
  rtAuto: () => { const e = DB.draft.exercises[UI.rt.ei], p = P(); delete p.restEx[e.ex]; rtDraft(y => y.ex === e.ex); UI.rt = null; rtRefresh(); closeModal(); renderSession(); },
  tpSet: el => { UI.rt.v = el.dataset.v; tempoModal(UI.rt.ei); },
  tpSave: () => { const x = UI.rt, e = DB.draft.exercises[x.ei], p = P(); p.tempoEx = p.tempoEx || {}; p.tempoEx[e.ex] = x.v; changeTempo(e, x.v); UI.rt = null; rtRefresh(); closeModal(); renderSession(); toast('Tempo gardé : ' + tpTxt(x.v)); },
  tpAuto: () => { const e = DB.draft.exercises[UI.rt.ei], p = P(); delete p.tempoEx[e.ex]; const { wk } = sessCtx(); changeTempo(e, tempoFor(EX[e.ex], e.presc, wk, p, e.role)); UI.rt = null; rtRefresh(); closeModal(); renderSession(); },
  tpHyp: el => { P().tempoHyp = el.dataset.v; rtRefresh(); render(); rtKeep(rtModal); },
  rtReset: el => { const p = P(), id = el.dataset.v; if (p.restEx) delete p.restEx[id]; if (p.tempoEx) delete p.tempoEx[id]; rtRefresh(); render(); rtKeep(rtModal); },
  /* −15 / +15 sur la barre de repos : gardé pour l’exercice en cours (et sa supersérie) */
  timerAdd: el => {
    const d = +el.dataset.v; TIMER.end += d * 1000; TIMER.total = Math.max(1, TIMER.total + d); tickTimer();
    const s = DB.draft, ids = TIMER.ref;
    if (!s || !ids || TIMER.mode !== 'rest') return;
    const p = P(), v = TIMER.keep = clamp((TIMER.keep || 90) + d, 15, 600); p.restEx = p.restEx || {};
    ids.forEach(id => p.restEx[id] = v); rtDraft(e => ids.includes(e.ex)); rtRefresh(); renderSession(); toast('Repos gardé : ' + restTxt(v));
  },
});
document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  if (d.rtall && UI.rt) UI.rt.all = el.checked;
  if (d.tp && UI.rt) { const v = [...document.querySelectorAll('[data-tp]')].map(x => x.value).join(''); UI.rt.v = v; setTimeout(() => tempoModal(UI.rt.ei), 0); }
  if (d.rr) { const p = P(), r = p.restRole = p.restRole || {}; if (el.value) r[d.rr] = +el.value; else delete r[d.rr]; rtRefresh(); setTimeout(render, 0); }
  if (d.set2 && UI.se) { const x = UI.se.s.exercises[+d.set2]; x.tempo = el.value; x.sets.forEach(y => delete y.tempo); }
});
document.addEventListener('input', e => { const d = e.target.dataset; if (d.csi != null && d.k === 'rest' && UI.cs) { const it = (UI.cs.items || [])[+d.csi], p = P(); if (it && p.restEx) delete p.restEx[it.ex]; } });
