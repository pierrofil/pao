/* PAO v2.1 — fatigue des sports d’endurance, alerte avant séance et échange de séance */
'use strict';

/* Part de chaque muscle selon le sport : 1 = muscle le plus sollicité. Coefficients choisis pour l’appli d’après les muscles décrits
   en course (quadriceps, ischios, fessiers, mollets), à vélo (quadriceps surtout, puis fessiers et ischios) et en crawl (dos, épaules, triceps, pectoraux). */
const SPORT_M = {
  course: { mol: 1, quad: 0.8, isch: 0.7, fess: 0.7, tronc: 0.2 },
  velo: { quad: 1, fess: 0.7, isch: 0.4, mol: 0.4 },
  hyrox: { quad: 1, fess: 0.8, mol: 0.7, isch: 0.6, dos: 0.5, epa: 0.5, tronc: 0.4, tri: 0.3, pec: 0.3, bic: 0.2 },
  natation: { dos: 1, epa: 0.9, tri: 0.6, pec: 0.6, tronc: 0.4, quad: 0.2 },
};
const hasDplus = k => k === 'course' || k === 'velo' || k === 'autre';
/* Course en côte : les descentes font travailler les quadriceps en freinage. +1 % par m de D+ au km, plafonné à +50 % (choix de l’appli, en supposant autant de descente que de montée).
   La difficulté générale du dénivelé est déjà dans le RPE et la durée. À vélo, pas de majoration : la descente ne freine pas les muscles. */
const downhill = c => c.type === 'course' && c.dplus > 0 && c.dist > 0 ? 1 + Math.min(0.5, c.dplus / c.dist / 100) : 1;
/* 60 UA (durée × RPE, Foster 2001) ≈ 1 série effective : choix de l’appli. Ex. 60 min à RPE 5 ≈ 5 séries, 2 h à RPE 6 ≈ 12 séries. */
const UA_PER_SET = 60;
function endedAgo(d, at) { const now = Date.now(); let t = at || new Date(d + 'T18:00').getTime(); if (t > now && d === todayISO()) t = now; return (now - t) / 36e5; }
/* chaque séance récente : heures écoulées, charge par muscle, durée de récupération */
function fatSources(p) {
  const out = [], add = (n, h, load) => { if (h < 0 || h > 96) return; const m = {}; Object.entries(load).forEach(([k, l]) => { if (!(l > 0)) return; const T = l >= 6 ? 72 : 48; if (h < T) m[k] = { f: Math.min(1, l / 8) * (1 - h / T), left: T - h }; }); if (Object.keys(m).length) out.push({ n, h, m }); };
  (p.sessions || []).forEach(s => {
    const load = {};
    s.exercises.forEach(e => {
      const ex = EX[e.ex]; if (!ex) return; const d = e.sets.filter(x => x.type !== 'warm' && x.done), n = e.eq || d.length; if (!d.length) return;
      const rp = d.reduce((a, x) => a + (x.rpe || 7.5), 0) / d.length, f = rp >= 8.5 ? 1.2 : rp <= 6 ? 0.8 : 1;
      ex.m.forEach(m => load[m] = (load[m] || 0) + n * f); ex.s.forEach(m => load[m] = (load[m] || 0) + n * 0.5 * f);
    });
    add(s.name, endedAgo(s.d, s.end), load);
  });
  (p.cardio || []).forEach(c => { const w = SPORT_M[c.type]; if (!w || !c.min) return; const ua = c.min * (c.rpe || 0) / UA_PER_SET; add(`${CARDIO[c.type].l} ${Math.round(c.min)} min${c.dplus ? ', ' + Math.round(c.dplus) + ' m D+' : ''}`, endedAgo(c.d, c.end), Object.fromEntries(Object.entries(w).map(([m, k]) => [m, ua * k * (m === 'quad' ? downhill(c) : 1)]))); });
  return out;
}
recoveryState = function (p) { const r = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0])); fatSources(p).forEach(s => Object.entries(s.m).forEach(([m, x]) => r[m] = Math.min(1, r[m] + x.f))); return r; };
readyIn = function (p) { const r = {}; fatSources(p).forEach(s => Object.entries(s.m).forEach(([m, x]) => r[m] = Math.max(r[m] || 0, x.left))); return r; };
function whyTired(p, m) { return fatSources(p).filter(s => s.m[m] && s.m[m].f >= 0.05).sort((a, b) => b.m[m].f - a.m[m].f).slice(0, 2).map(s => s.n); }

/* ================= Alerte avant séance ================= */
const RED = REC_L[0][0];
function sessHeat(pr, wk, ti, p, fat) {
  const w = {};
  weekSlots(pr, wk, ti, p).filter(s => ['main', 'main2', 'sec', 'acc'].includes(s.role)).forEach(s => { const n = prescribe(pr, wk, ti, s, p).sets || 1; EX[s.ex].m.forEach(m => w[m] = (w[m] || 0) + n); });
  const tot = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  return { red: Object.keys(w).filter(m => fat[m] >= RED), heat: Object.entries(w).reduce((a, [m, n]) => a + n * fat[m], 0) / tot };
}
const aheadOf = pr => (pr.progress.ahead && pr.progress.ahead.w === pr.progress.week ? pr.progress.ahead.t : []);
/* séance prévue terminée : on avance, en sautant celles déjà faites à l’avance cette semaine */
function advanceProg(pr) {
  const g = pr.progress, done = aheadOf(pr); g.idx++;
  while (g.idx < pr.templates.length && done.includes(g.idx)) g.idx++;
  if (g.idx >= pr.templates.length) { g.idx = 0; g.week++; delete g.ahead; }
}
function markAhead(pr, ti) { const g = pr.progress; if (ti <= g.idx || ti >= pr.templates.length) return; const t = aheadOf(pr); if (!t.includes(ti)) t.push(ti); g.ahead = { w: g.week, t }; }
/* meilleure séance de remplacement : encore à faire cette semaine, sans muscle rouge, nettement moins fatiguée */
function tiredCheck(p, ti) {
  const pr = p.program; if (!pr || pr.progress.week > pr.weeks || !pr.templates[ti]) return null;
  const wk = pr.plan[pr.progress.week - 1], fat = recoveryState(p), h = sessHeat(pr, wk, ti, p, fat); if (!h.red.length) return null;
  const rd = readyIn(p), alt = pr.templates.map((t, i) => i).filter(i => i > pr.progress.idx && i !== ti && !aheadOf(pr).includes(i)).map(i => ({ i, ...sessHeat(pr, wk, i, p, fat) })).filter(x => !x.red.length && x.heat < h.heat * 0.7).sort((a, b) => a.heat - b.heat)[0];
  return { red: h.red, wait: Math.max(...h.red.map(m => rd[m] || 0)), alt: alt ? alt.i : null, planned: ti === pr.progress.idx };
}
function tiredText(p, c) { const g = {}; c.red.forEach(m => { const y = whyTired(p, m).join(' + '); (g[y] = g[y] || []).push(MUSCLES[m]); }); return Object.entries(g).map(([y, l]) => `<b>${l.join(', ')}</b>${y ? ` (${esc(y)})` : ''}`).join(' · '); }
function tiredBanner(p, ti) {
  const c = tiredCheck(p, ti); if (!c) return '';
  return `<div class="alert warn" style="margin:10px 0"><span class="ic"><i class="sw" style="background:${REC_L[0][2]}"></i></span><div>Encore fatigué : ${tiredText(p, c)}. Récupéré dans ≈ ${hTxt(c.wait)}.${c.alt != null && c.planned ? `<div class="row" style="margin-top:8px"><button class="btn sm primary" data-a="startAhead" data-v="${c.alt}">Faire plutôt « ${esc(P().program.templates[c.alt].name)} »</button></div>` : ''}</div></div>`;
}
function tiredModal(ti, c) {
  const p = P(), pr = p.program, o = (a, v, l, d) => `<button class="opt" data-a="${a}" data-v="${v}" data-force="1"><b>${esc(l)}</b><small>${esc(d)}</small></button>`;
  openModal(`<h2>Muscles encore fatigués</h2><p class="small">${tiredText(p, c)}</p><p class="small muted">Estimation : récupéré dans ≈ ${hTxt(c.wait)}. Ce n’est pas une mesure, tes sensations comptent plus.</p><div class="opts">
    ${c.alt != null && c.planned ? o('startAhead', c.alt, 'Faire plutôt : ' + pr.templates[c.alt].name, 'Muscles plus frais. « ' + pr.templates[ti].name + ' » reste la prochaine séance.') : ''}
    ${o('startLight', ti, 'Version allégée', 'Même séance, moins de séries et moins d’intensité')}
    ${o('startSession', ti, 'Garder la séance prévue', 'Je me sens bien')}</div><button class="btn ghost block" data-a="closeModal">Pas maintenant</button>`);
}
function launch(ti, light, ahead) {
  closeModal(); if (DB.draft) { UI.sessionOpen = true; render(); toast('Une séance est déjà en cours'); return; }
  const s = DB.draft = buildSession(ti, light); if (ahead) s.ahead = true; s.pausedTotal = 0; s.pausedAt = null; UI.sessionOpen = true; save(); render(); scrollTo(0, 0); wakeOn(); toast('Chrono lancé — bonne séance !');
}
{ const base = A.startSession;
  A.startSession = el => {
    const p = P(), ti = +el.dataset.v, c = !DB.draft && !el.dataset.force && p.program ? tiredCheck(p, ti) : null;
    if (c) tiredModal(ti, c); else base(el);
  }; }
Object.assign(A, {
  startAhead: el => launch(+el.dataset.v, false, true),
  startLight: el => launch(+el.dataset.v, true, false),
  mpt: el => { const m = el.dataset.v, v = UI.mapVals, c = $('#cap-map'), y = whyTired(P(), m); if (c) c.innerHTML = `<b>${MUSCLES[m]}</b> : ${lvlOf(REC_L, v.fat[m])[1].toLowerCase()}${v.rd[m] > 0 && v.fat[m] >= 0.1 ? ', encore ≈ ' + hTxt(v.rd[m]) : ''} · ${fmt(v.vol[m])} séries cette semaine${y.length ? `<br><span class="tiny dim">À cause de : ${y.map(esc).join(' + ')}</span>` : ''}`; },
});
